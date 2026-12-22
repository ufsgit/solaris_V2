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

  const customFields = cfRows.map((c) => ({
    ...c,
    options: parseJsonArray(c.options),
  }));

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
