const { pool } = require('../../../../db');

async function attachOptionsToCustomFields(fields) {
  if (!Array.isArray(fields) || fields.length === 0) return fields;
  const fieldIds = [...new Set(fields.map((f) => Number(f.customFieldId)).filter((id) => id > 0))];
  if (fieldIds.length === 0) return fields;

  const [optRows] = await pool.query(
    `SELECT field_id AS fieldId, option_id AS optionId, option_label AS optionLabel
     FROM custom_field_options
     WHERE field_id IN (?) AND is_deleted = 0
     ORDER BY sort_order ASC, option_id ASC`,
    [fieldIds]
  );

  const optMap = new Map();
  for (const opt of optRows) {
    const key = Number(opt.fieldId);
    if (!optMap.has(key)) optMap.set(key, []);
    optMap.get(key).push({ optionId: opt.optionId, optionLabel: opt.optionLabel });
  }

  return fields.map((f) => ({
    ...f,
    options: optMap.get(Number(f.customFieldId)) || [],
  }));
}

async function getNextTask({
  processFlowString = '',
  taskTypeId = null,
  leadId = null,
  statusId = null,
  enquiryForIds = [],
  eventFields = {},
  loginUserId = null,
}) {
  let leadRow = null;
  if (leadId) {
    const [[lr]] = await pool.query(
      'SELECT * FROM leads WHERE lead_id = ? AND is_deleted = 0 LIMIT 1',
      [Number(leadId)]
    );
    leadRow = lr || null;
  }

  let effectiveEnquiryForIds = Array.isArray(enquiryForIds) ? enquiryForIds : [];
  if (effectiveEnquiryForIds.length === 0 && leadRow) {
    let rawEf = leadRow.enquiry_for;
    if (typeof rawEf === 'string') {
      try {
        rawEf = JSON.parse(rawEf);
      } catch {
        rawEf = [];
      }
    }
    if (Array.isArray(rawEf)) {
      effectiveEnquiryForIds = rawEf
        .map((item) => Number(item?.id ?? item))
        .filter((id) => Number.isInteger(id) && id > 0);
    }
  }

  let flowRows = [];
  if (processFlowString) {
    [flowRows] = await pool.query(
      `SELECT
         flow_id AS flowId,
         process_flow_string AS processFlowString,
         enquiry_for_id AS enquiryForId,
         enquiry_for AS enquiryFor,
         task_type_id AS taskTypeId,
         task_type_name AS taskTypeName,
         status_id AS statusId,
         status_name AS statusName,
         update_in_lead_status AS updateInLeadStatus,
         lead_status_id AS leadStatusId,
         lead_status_name AS leadStatusName,
         template_id AS templateId,
         msg_template_id AS msgTemplateId
       FROM process_flow
       WHERE is_deleted = 0
         AND is_active = 1
         AND process_flow_string = ?
       ORDER BY flow_id ASC`,
      [processFlowString]
    );
    if (flowRows.length === 0) {
      [flowRows] = await pool.query(
        `SELECT
           flow_id AS flowId,
           process_flow_string AS processFlowString,
           enquiry_for_id AS enquiryForId,
           enquiry_for AS enquiryFor,
           task_type_id AS taskTypeId,
           task_type_name AS taskTypeName,
           status_id AS statusId,
           status_name AS statusName,
           update_in_lead_status AS updateInLeadStatus,
           lead_status_id AS leadStatusId,
           lead_status_name AS leadStatusName,
           template_id AS templateId,
           msg_template_id AS msgTemplateId
         FROM process_flow
         WHERE is_deleted = 0
           AND is_active = 1
           AND process_flow_string LIKE CONCAT(?, '-%')
         ORDER BY flow_id ASC`,
        [processFlowString]
      );
    }
  } else {
    const efFilterSql =
      effectiveEnquiryForIds.length > 0
        ? `AND (${effectiveEnquiryForIds.map(() => 'JSON_CONTAINS(enquiry_for_id, CAST(? AS JSON))').join(' OR ')})`
        : '';
    const efParams = effectiveEnquiryForIds;

    [flowRows] = await pool.query(
      `SELECT
         flow_id AS flowId,
         process_flow_string AS processFlowString,
         enquiry_for_id AS enquiryForId,
         enquiry_for AS enquiryFor,
         task_type_id AS taskTypeId,
         task_type_name AS taskTypeName,
         status_id AS statusId,
         status_name AS statusName,
         update_in_lead_status AS updateInLeadStatus,
         lead_status_id AS leadStatusId,
         lead_status_name AS leadStatusName,
         template_id AS templateId,
         msg_template_id AS msgTemplateId
       FROM process_flow
       WHERE is_deleted = 0
         AND is_active = 1
         AND task_type_id = ?
         AND status_id = ?
         ${efFilterSql}
       ORDER BY flow_id ASC`,
      [Number(taskTypeId), Number(statusId), ...efParams]
    );
  }

  let flow = null;
  let customFields = [];
  let documents = [];
  let nextTasks = [];

  for (const candidate of flowRows) {
    const [cfRows] = await pool.query(
      `SELECT
         pfcf.id,
         pfcf.flow_id AS flowId,
         pfcf.custom_field_id AS customFieldId,
         pfcf.custom_field_name AS customFieldName,
         pfcf.custom_field_type AS customFieldType,
         pfcf.option_id AS optionId,
         pfcf.option_name AS optionName,
         pfcf.is_view_only AS isViewOnly,
         pfcf.is_event AS isEvent,
         pfcf.is_data_entry AS isDataEntry,
         pfcf.is_mandatory AS isMandatory,
         cf.field_name AS fieldName,
         cf.update_in_task AS updateInTask
       FROM process_flow_custom_fields pfcf
       LEFT JOIN custom_fields cf ON cf.field_id = pfcf.custom_field_id
       WHERE pfcf.flow_id = ? AND pfcf.is_deleted = 0
       ORDER BY pfcf.id ASC`,
      [candidate.flowId]
    );

    const eventRows = cfRows.filter((c) => Number(c.isEvent) === 1);
    const allEventsMatch =
      eventRows.length === 0 ||
      eventRows.every((ev) => {
        const overrideVal =
          eventFields && eventFields[ev.customFieldId] !== undefined
            ? String(eventFields[ev.customFieldId])
            : null;
        const leadVal =
          leadRow && ev.fieldName
            ? String(leadRow[`${ev.fieldName}_option_id`] ?? '')
            : '';
        const actual = (overrideVal !== null ? overrideVal : leadVal).trim();
        return actual === String(ev.optionId ?? '').trim();
      });

    if (allEventsMatch) {
      flow = candidate;
      customFields = cfRows.map((c) => ({
        ...c,
        currentValue: leadRow && c.fieldName ? leadRow[c.fieldName] ?? null : null,
        currentOptionId: leadRow && c.fieldName ? leadRow[`${c.fieldName}_option_id`] ?? null : null,
      }));
      break;
    }
  }

  if (flow?.flowId) {
    const [[docRows], [taskRows]] = await Promise.all([
      pool.query(
        `SELECT
           Process_Flow_Documents_Id AS processFlowDocumentId,
           flow_id AS flowId,
           Document_Type_Id AS documentTypeId,
           Document_Name AS documentName,
           is_view AS isView,
           is_select AS isSelect,
           is_mandatory AS isMandatory
         FROM process_flow_documents
         WHERE flow_id = ? AND is_deleted = 0
         ORDER BY Process_Flow_Documents_Id ASC`,
        [flow.flowId]
      ),
      pool.query(
        `SELECT
           flow_task_id AS flowTaskId,
           flow_id AS flowId,
           company_id AS companyId,
           company_name AS companyName,
           branch_id AS branchId,
           branch_name AS branchName,
           department_id AS departmentId,
           department_name AS departmentName,
           task_type_id AS taskTypeId,
           task_name AS taskName,
           Show_User AS showUser,
           user_id AS userId,
           user_name AS userName
         FROM process_flow_task
         WHERE flow_id = ? AND is_deleted = 0
         ORDER BY flow_task_id ASC`,
        [flow.flowId]
      ),
    ]);
    customFields = await attachOptionsToCustomFields(customFields);

    documents = docRows;
    if (leadId && documents.length > 0) {
      const [leadDocs] = await pool.query(
        `SELECT document_type_id AS documentTypeId, document_name AS documentName, document_path AS documentPath
         FROM lead_documents
         WHERE lead_id = ? AND is_deleted = 0
         ORDER BY lead_document_id DESC`,
        [Number(leadId)]
      );
      const docMap = new Map();
      for (const ld of leadDocs) {
        const key = Number(ld.documentTypeId);
        if (!docMap.has(key)) docMap.set(key, ld);
      }
      documents = documents.map((d) => {
        const existing = docMap.get(Number(d.documentTypeId));
        return {
          ...d,
          documentPath: existing?.documentPath || null,
          uploadedFileName: existing?.documentName || null,
        };
      });
    }
    nextTasks = taskRows;
  } else if (flowRows.length > 1) {
    const candidateIds = flowRows.map((r) => r.flowId);
    const [allEventRows] = await pool.query(
      `SELECT
         pfcf.id,
         pfcf.flow_id AS flowId,
         pfcf.custom_field_id AS customFieldId,
         pfcf.custom_field_name AS customFieldName,
         pfcf.custom_field_type AS customFieldType,
         pfcf.option_id AS optionId,
         pfcf.option_name AS optionName,
         pfcf.is_view_only AS isViewOnly,
         pfcf.is_event AS isEvent,
         pfcf.is_data_entry AS isDataEntry,
         pfcf.is_mandatory AS isMandatory,
         cf.field_name AS fieldName,
         cf.update_in_task AS updateInTask
       FROM process_flow_custom_fields pfcf
       LEFT JOIN custom_fields cf ON cf.field_id = pfcf.custom_field_id
       WHERE pfcf.flow_id IN (?) AND pfcf.is_deleted = 0 AND pfcf.is_event = 1
       ORDER BY pfcf.custom_field_id ASC, pfcf.id ASC`,
      [candidateIds]
    );
    const seenFieldIds = new Set();
    customFields = allEventRows
      .filter((c) => {
        if (seenFieldIds.has(c.customFieldId)) return false;
        seenFieldIds.add(c.customFieldId);
        return true;
      })
      .map((c) => ({
        ...c,
        currentValue: leadRow && c.fieldName ? leadRow[c.fieldName] ?? null : null,
        currentOptionId: leadRow && c.fieldName ? leadRow[`${c.fieldName}_option_id`] ?? null : null,
      }));
    customFields = await attachOptionsToCustomFields(customFields);
  }

  return {
    taskTypeId: Number(taskTypeId),
    leadId: leadId ? Number(leadId) : null,
    statusId: Number(statusId),
    loginUserId: loginUserId ? Number(loginUserId) : null,
    requiresEventSelection: !flow && flowRows.length > 1,
    flow,
    customFields,
    documents,
    nextTasks,
  };
}

module.exports = { getNextTask };

