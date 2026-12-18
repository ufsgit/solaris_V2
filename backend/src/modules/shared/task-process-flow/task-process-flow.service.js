const { pool } = require('../../../../db');

async function getNextTask({
  processFlowString = '',
  taskTypeId = null,
  leadId = null,
  statusId = null,
  enquiryForIds = [],
  loginUserId = null,
}) {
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
       ORDER BY flow_id ASC
       LIMIT 1`,
      [processFlowString]
    );
  } else {
    const efFilterSql =
      Array.isArray(enquiryForIds) && enquiryForIds.length > 0
        ? `AND (${enquiryForIds.map(() => 'JSON_CONTAINS(enquiry_for_id, CAST(? AS JSON))').join(' OR ')})`
        : '';
    const efParams =
      Array.isArray(enquiryForIds) && enquiryForIds.length > 0 ? enquiryForIds : [];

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
       ORDER BY flow_id ASC
       LIMIT 1`,
      [Number(taskTypeId), Number(statusId), ...efParams]
    );
  }

  const flow = flowRows[0] || null;
  let customFields = [];
  let documents = [];
  let nextTasks = [];

  if (flow?.flowId) {
    const [[cfRows], [docRows], [taskRows]] = await Promise.all([
      pool.query(
        `SELECT
           id,
           flow_id AS flowId,
           custom_field_id AS customFieldId,
           custom_field_name AS customFieldName,
           custom_field_type AS customFieldType,
           option_id AS optionId,
           option_name AS optionName,
           is_view_only AS isViewOnly,
           is_event AS isEvent,
           is_data_entry AS isDataEntry,
           is_mandatory AS isMandatory
         FROM process_flow_custom_fields
         WHERE flow_id = ? AND is_deleted = 0
         ORDER BY id ASC`,
        [flow.flowId]
      ),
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
    customFields = cfRows;
    documents = docRows;
    nextTasks = taskRows;
  }

  return {
    taskTypeId: Number(taskTypeId),
    leadId: leadId ? Number(leadId) : null,
    statusId: Number(statusId),
    loginUserId: loginUserId ? Number(loginUserId) : null,
    flow,
    customFields,
    documents,
    nextTasks,
  };
}

module.exports = { getNextTask };

