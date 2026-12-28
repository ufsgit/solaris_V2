const { pool } = require('../../../../db');

function parseJsonArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function getNextTask({
  processFlowString = '',
  leadId = null,
  loginUserId = null,
}) {
  const cleanPfString = String(processFlowString || '').trim();
  const parsedLeadId = leadId ? Number(leadId) : null;
  const parsedUserId = loginUserId ? Number(loginUserId) : null;

  if (!cleanPfString) {
    return {
      leadId: parsedLeadId,
      loginUserId: parsedUserId,
      requiresEventSelection: false,
      flow: null,
      customFields: [],
      documents: [],
      nextTasks: [],
    };
  }

  const [sets] = await pool.query(
    'CALL task_process_flow_get_next_task(?, ?, ?)',
    [cleanPfString, parsedLeadId, parsedUserId]
  );

  const flowRows = Array.isArray(sets?.[0]) ? sets[0] : [];
  const cfRows = Array.isArray(sets?.[1]) ? sets[1] : [];
  const docRows = Array.isArray(sets?.[2]) ? sets[2] : [];
  const taskRows = Array.isArray(sets?.[3]) ? sets[3] : [];

  const requiresEventSelection = flowRows.length > 1;
  const flow = flowRows.length === 1 ? flowRows[0] : null;

  const needsLeadValues =
    parsedLeadId &&
    cfRows.some(
      (c) =>
        Number(c.isViewOnly) === 1 ||
        (Number(c.isEvent) === 1 && Number(c.isDataEntry) === 0)
    );

  let leadRow = null;
  if (needsLeadValues) {
    const [[row]] = await pool.query(
      'SELECT * FROM leads WHERE lead_id = ? AND is_deleted = 0 LIMIT 1',
      [parsedLeadId]
    );
    leadRow = row || null;
  }

  const customFields = cfRows.map((c) => {
    const shouldAttachLeadVal =
      leadRow &&
      (Number(c.isViewOnly) === 1 ||
        (Number(c.isEvent) === 1 && Number(c.isDataEntry) === 0));
    const fieldName = shouldAttachLeadVal && c.fieldName ? String(c.fieldName).trim() : '';
    const rawVal = fieldName ? leadRow[fieldName] : undefined;
    const rawOptId = fieldName ? leadRow[`${fieldName}_option_id`] : undefined;
    return {
      ...c,
      currentValue: rawVal !== undefined ? rawVal : null,
      currentOptionId: rawOptId !== undefined ? rawOptId : null,
      options: parseJsonArray(c.options),
    };
  });

  return {
    leadId: parsedLeadId,
    loginUserId: parsedUserId,
    requiresEventSelection,
    flow,
    customFields,
    documents: docRows,
    nextTasks: taskRows,
  };
}

module.exports = { getNextTask };
