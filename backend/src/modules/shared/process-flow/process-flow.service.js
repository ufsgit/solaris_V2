const { pool } = require('../../../../db');

async function listProcessFlows({ search = '', enquiryForId = null, page = 1, limit = 50 } = {}) {
  const offset = (page - 1) * limit;
  const searchTerm = search ? `%${search.trim()}%` : null;

  const whereClauses = ['pf.is_deleted = 0'];
  const params = [];

  if (enquiryForId) {
    whereClauses.push('pf.enquiry_for_id = ?');
    params.push(Number(enquiryForId));
  }
  if (searchTerm) {
    whereClauses.push(
      '(pf.task_type_name LIKE ? OR pf.enquiry_for_name LIKE ? OR pf.status_name LIKE ? OR pf.process_flow_string LIKE ?)'
    );
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  const whereSql = whereClauses.join(' AND ');

  const [rows] = await pool.query(
    `SELECT pf.flow_id AS id,
            pf.flow_id AS \`order\`,
            COALESCE(NULLIF(pf.task_type_name, ''), pf.process_flow_string, CONCAT('Flow #', pf.flow_id)) AS name,
            pf.enquiry_for_id AS enquiryForId,
            pf.enquiry_for_name AS enquiryForName,
            pf.enquiry_for_name AS enquiryFor,
            pf.status_name AS status
     FROM process_flow pf
     WHERE ${whereSql}
     ORDER BY pf.flow_id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM process_flow pf WHERE ${whereSql}`,
    params
  );
  const total = Number(countRows?.[0]?.total || 0);

  const formattedRows = (rows || []).map((row) => {
    let ef = row.enquiryFor;
    if (typeof ef === 'string') {
      try {
        ef = JSON.parse(ef);
      } catch {
        // keep as string
      }
    }
    const enquiryForText = Array.isArray(ef)
      ? ef.map((e) => e?.name).filter(Boolean).join(', ')
      : ef || '';
    return {
      ...row,
      enquiryFor: enquiryForText,
    };
  });

  return {
    data: formattedRows,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

function buildProcessFlowString(payload = {}) {
  const enquiryForIds = Array.isArray(payload.enquiryForId)
    ? payload.enquiryForId.filter((id) => id != null).join(',')
    : payload.enquiryForId != null
    ? String(payload.enquiryForId)
    : '';
  const taskTypeId = payload.taskTypeId != null ? String(payload.taskTypeId) : '';
  const statusId = payload.statusId != null ? String(payload.statusId) : '';
  const cfParts = Array.isArray(payload.customFields)
    ? payload.customFields
        .map((cf) => ({
          cfId: cf?.customFieldId ?? cf?.id,
          optionId: cf?.optionId,
          isEvent: cf?.isEvent ?? cf?.is_event ?? 1,
        }))
        .filter((cf) => Number(cf.isEvent) === 1 && cf.cfId != null && cf.optionId != null && cf.optionId !== '')
        .sort((a, b) => Number(a.cfId) - Number(b.cfId))
        .map((cf) => `${cf.cfId}[${cf.optionId}]`)
    : [];

  return [enquiryForIds, taskTypeId, statusId, ...cfParts].filter(Boolean).join('-') || 'Process Flow';
}

async function createProcessFlow(payload = {}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const processFlowString = buildProcessFlowString(payload);

    const [pfResult] = await conn.query(
      `INSERT INTO process_flow (
        process_flow_string,
        enquiry_for_id,
        enquiry_for_name,
        task_type_id,
        task_type_name,
        status_id,
        status_name,
        update_in_lead_status,
        lead_status_id,
        lead_status_name,
        template_id,
        msg_template_id,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        processFlowString,
        Array.isArray(payload.enquiryForId) ? (payload.enquiryForId[0] ?? null) : (payload.enquiryForId ?? null),
        payload.enquiryForName || (Array.isArray(payload.enquiryFor) ? payload.enquiryFor.map((e) => e.name || e.label || '').filter(Boolean).join(', ') : '') || null,
        payload.taskTypeId || null,
        payload.taskTypeName || '',
        payload.statusId || null,
        payload.statusName || '',
        payload.updateInLeadStatus ? 1 : 0,
        payload.leadStatusId || null,
        payload.leadStatusName || '',
        payload.templateId || null,
        payload.msgTemplateId || null,
      ]
    );

    const flowId = pfResult.insertId;

    const customFields = Array.isArray(payload.customFields) ? payload.customFields : [];
    for (const cf of customFields) {
      await conn.query(
        `INSERT INTO process_flow_custom_fields (
          flow_id,
          custom_field_id,
          custom_field_name,
          custom_field_type,
          option_id,
          option_name,
          is_view_only,
          is_event,
          is_data_entry,
          is_mandatory,
          is_deleted
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          flowId,
          cf.id || null,
          cf.label || '',
          cf.fieldType || 'text',
          cf.optionId || null,
          cf.optionName || null,
          cf.isViewOnly ? 1 : 0,
          cf.isEvent ? 1 : 0,
          cf.isDataEntry ? 1 : 0,
          cf.isMandatory ? 1 : 0,
        ]
      );
    }

    const taskList =
      Array.isArray(payload.tasks) && payload.tasks.length > 0
        ? payload.tasks
        : payload.task
        ? [payload.task]
        : [];
    for (const task of taskList) {
      if (task && (task.branchId || task.departmentId || task.taskTypeId)) {
        await conn.query(
          `INSERT INTO process_flow_task (
            flow_id,
            company_id,
            company_name,
            branch_id,
            branch_name,
            department_id,
            department_name,
            task_type_id,
            task_name,
            Show_User,
            user_id,
            user_name,
            is_deleted
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            flowId,
            task.companyId || null,
            task.companyName || '',
            task.branchId || null,
            task.branchName || '',
            task.departmentId || null,
            task.departmentName || '',
            task.taskTypeId || null,
            task.taskName || '',
            task.showUser ? 1 : 0,
            task.userId || null,
            task.userName || '',
          ]
        );
      }
    }

    const documents = Array.isArray(payload.documents) ? payload.documents : [];
    for (const doc of documents) {
      if (!doc.view && !doc.selected && !doc.mandatory) continue;
      await conn.query(
        `INSERT INTO process_flow_documents (
          flow_id,
          Document_Type_Id,
          Document_Name,
          is_view,
          is_select,
          is_mandatory,
          is_deleted
        ) VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [
          flowId,
          doc.id || null,
          doc.name || '',
          doc.view ? 1 : 0,
          doc.selected ? 1 : 0,
          doc.mandatory ? 1 : 0,
        ]
      );
    }

    await conn.commit();
    return { flowId };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function getProcessFlowById(id) {
  const [rows] = await pool.query(
    `SELECT * FROM process_flow WHERE flow_id = ? AND is_deleted = 0 LIMIT 1`,
    [id]
  );
  const flow = rows?.[0];
  if (!flow) return null;

  const [customFields] = await pool.query(
    `SELECT custom_field_id AS id,
            custom_field_name AS label,
            custom_field_type AS fieldType,
            option_id AS optionId,
            option_name AS optionName,
            is_view_only AS isViewOnly,
            is_event AS isEvent,
            is_data_entry AS isDataEntry,
            is_mandatory AS isMandatory
     FROM process_flow_custom_fields
     WHERE flow_id = ? AND is_deleted = 0`,
    [id]
  );

  const [tasks] = await pool.query(
    `SELECT company_id AS companyId,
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
     WHERE flow_id = ? AND is_deleted = 0`,
    [id]
  );

  const [documents] = await pool.query(
    `SELECT Document_Type_Id AS id,
            Document_Name AS name,
            is_view AS view,
            is_select AS selected,
            is_mandatory AS mandatory
     FROM process_flow_documents
     WHERE flow_id = ? AND is_deleted = 0`,
    [id]
  );

  return {
    flowId: flow.flow_id,
    enquiryForId: flow.enquiry_for_id,
    enquiryForName: flow.enquiry_for_name || '',
    enquiryFor: flow.enquiry_for_name || '',
    taskTypeId: flow.task_type_id,
    taskTypeName: flow.task_type_name,
    statusId: flow.status_id,
    statusName: flow.status_name,
    updateInLeadStatus: Boolean(flow.update_in_lead_status),
    leadStatusId: flow.lead_status_id,
    leadStatusName: flow.lead_status_name,
    templateId: flow.template_id || '',
    msgTemplateId: flow.msg_template_id || '',
    customFields: (customFields || []).map((cf) => ({
      ...cf,
      isViewOnly: Boolean(cf.isViewOnly),
      isEvent: Boolean(cf.isEvent),
      isDataEntry: Boolean(cf.isDataEntry),
      isMandatory: Boolean(cf.isMandatory),
    })),
    task: tasks?.[0] || null,
    tasks: (tasks || []).map((t) => ({
      ...t,
      showUser: Boolean(t.showUser),
    })),
    documents: (documents || []).map((d) => ({
      ...d,
      selected: Boolean(d.selected),
      mandatory: Boolean(d.mandatory),
    })),
  };
}

async function updateProcessFlow(id, payload = {}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const processFlowString = buildProcessFlowString(payload);

    await conn.query(
      `UPDATE process_flow SET
        process_flow_string = ?,
        enquiry_for_id = ?,
        enquiry_for_name = ?,
        task_type_id = ?,
        task_type_name = ?,
        status_id = ?,
        status_name = ?,
        update_in_lead_status = ?,
        lead_status_id = ?,
        lead_status_name = ?,
        template_id = ?,
        msg_template_id = ?
       WHERE flow_id = ? AND is_deleted = 0`,
      [
        processFlowString,
        Array.isArray(payload.enquiryForId) ? (payload.enquiryForId[0] ?? null) : (payload.enquiryForId ?? null),
        payload.enquiryForName || (Array.isArray(payload.enquiryFor) ? payload.enquiryFor.map((e) => e.name || e.label || '').filter(Boolean).join(', ') : '') || null,
        payload.taskTypeId || null,
        payload.taskTypeName || '',
        payload.statusId || null,
        payload.statusName || '',
        payload.updateInLeadStatus ? 1 : 0,
        payload.leadStatusId || null,
        payload.leadStatusName || '',
        payload.templateId || null,
        payload.msgTemplateId || null,
        id,
      ]
    );

    const [existingCfRows] = await conn.query(
      `SELECT id, custom_field_id FROM process_flow_custom_fields WHERE flow_id = ? AND is_deleted = 0`,
      [id]
    );
    const existingCfMap = new Map(
      (existingCfRows || []).map((r) => [Number(r.custom_field_id), r.id])
    );
    const customFields = Array.isArray(payload.customFields) ? payload.customFields : [];
    const keptCfIds = new Set();
    for (const cf of customFields) {
      const cfId = Number(cf.id);
      const existingId = existingCfMap.get(cfId);
      if (existingId) {
        keptCfIds.add(existingId);
        await conn.query(
          `UPDATE process_flow_custom_fields SET
            custom_field_name = ?, custom_field_type = ?, option_id = ?, option_name = ?,
            is_view_only = ?, is_event = ?, is_data_entry = ?, is_mandatory = ?
           WHERE id = ?`,
          [
            cf.label || '',
            cf.fieldType || 'text',
            cf.optionId || null,
            cf.optionName || null,
            cf.isViewOnly ? 1 : 0,
            cf.isEvent ? 1 : 0,
            cf.isDataEntry ? 1 : 0,
            cf.isMandatory ? 1 : 0,
            existingId,
          ]
        );
      } else {
        await conn.query(
          `INSERT INTO process_flow_custom_fields (
            flow_id, custom_field_id, custom_field_name, custom_field_type, option_id, option_name,
            is_view_only, is_event, is_data_entry, is_mandatory, is_deleted
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            id,
            cf.id || null,
            cf.label || '',
            cf.fieldType || 'text',
            cf.optionId || null,
            cf.optionName || null,
            cf.isViewOnly ? 1 : 0,
            cf.isEvent ? 1 : 0,
            cf.isDataEntry ? 1 : 0,
            cf.isMandatory ? 1 : 0,
          ]
        );
      }
    }
    const removedCfIds = (existingCfRows || []).map((r) => r.id).filter((rid) => !keptCfIds.has(rid));
    if (removedCfIds.length > 0) {
      await conn.query(`UPDATE process_flow_custom_fields SET is_deleted = 1 WHERE id IN (?)`, [removedCfIds]);
    }

    const [taskPkRows] = await conn.query(
      `SHOW KEYS FROM process_flow_task WHERE Key_name = 'PRIMARY'`
    );
    const taskPkCol = taskPkRows?.[0]?.Column_name || 'id';
    const [existingTaskRows] = await conn.query(
      `SELECT \`${taskPkCol}\` AS pkId FROM process_flow_task WHERE flow_id = ? AND is_deleted = 0 ORDER BY \`${taskPkCol}\` ASC`,
      [id]
    );
    const taskList = (
      Array.isArray(payload.tasks) && payload.tasks.length > 0
        ? payload.tasks
        : payload.task
        ? [payload.task]
        : []
    ).filter((t) => t && (t.branchId || t.departmentId || t.taskTypeId));
    for (let i = 0; i < taskList.length; i++) {
      const task = taskList[i];
      const existingTask = existingTaskRows?.[i];
      if (existingTask) {
        await conn.query(
          `UPDATE process_flow_task SET
            company_id = ?, company_name = ?,
            branch_id = ?, branch_name = ?, department_id = ?, department_name = ?,
            task_type_id = ?, task_name = ?, Show_User = ?, user_id = ?, user_name = ?
           WHERE \`${taskPkCol}\` = ?`,
          [
            task.companyId || null,
            task.companyName || '',
            task.branchId || null,
            task.branchName || '',
            task.departmentId || null,
            task.departmentName || '',
            task.taskTypeId || null,
            task.taskName || '',
            task.showUser ? 1 : 0,
            task.userId || null,
            task.userName || '',
            existingTask.pkId,
          ]
        );
      } else {
        await conn.query(
          `INSERT INTO process_flow_task (
            flow_id, company_id, company_name, branch_id, branch_name, department_id, department_name,
            task_type_id, task_name, Show_User, user_id, user_name, is_deleted
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
          [
            id,
            task.companyId || null,
            task.companyName || '',
            task.branchId || null,
            task.branchName || '',
            task.departmentId || null,
            task.departmentName || '',
            task.taskTypeId || null,
            task.taskName || '',
            task.showUser ? 1 : 0,
            task.userId || null,
            task.userName || '',
          ]
        );
      }
    }
    if ((existingTaskRows || []).length > taskList.length) {
      const removedTaskIds = existingTaskRows.slice(taskList.length).map((r) => r.pkId);
      await conn.query(`UPDATE process_flow_task SET is_deleted = 1 WHERE \`${taskPkCol}\` IN (?)`, [removedTaskIds]);
    }

    const [existingDocRows] = await conn.query(
      `SELECT Document_Type_Id FROM process_flow_documents WHERE flow_id = ? AND is_deleted = 0`,
      [id]
    );
    const existingDocSet = new Set((existingDocRows || []).map((r) => Number(r.Document_Type_Id)));
    const documents = Array.isArray(payload.documents) ? payload.documents : [];
    const keptDocTypeIds = new Set();
    for (const doc of documents) {
      if (!doc.view && !doc.selected && !doc.mandatory) continue;
      const docTypeId = Number(doc.id);
      if (existingDocSet.has(docTypeId)) {
        keptDocTypeIds.add(docTypeId);
        await conn.query(
          `UPDATE process_flow_documents SET
            Document_Name = ?, is_view = ?, is_select = ?, is_mandatory = ?
           WHERE flow_id = ? AND Document_Type_Id = ? AND is_deleted = 0`,
          [doc.name || '', doc.view ? 1 : 0, doc.selected ? 1 : 0, doc.mandatory ? 1 : 0, id, docTypeId]
        );
      } else {
        await conn.query(
          `INSERT INTO process_flow_documents (
            flow_id, Document_Type_Id, Document_Name, is_view, is_select, is_mandatory, is_deleted
          ) VALUES (?, ?, ?, ?, ?, ?, 0)`,
          [id, doc.id || null, doc.name || '', doc.view ? 1 : 0, doc.selected ? 1 : 0, doc.mandatory ? 1 : 0]
        );
      }
    }
    const removedDocTypeIds = (existingDocRows || [])
      .map((r) => Number(r.Document_Type_Id))
      .filter((dtId) => !keptDocTypeIds.has(dtId));
    if (removedDocTypeIds.length > 0) {
      await conn.query(
        `UPDATE process_flow_documents SET is_deleted = 1 WHERE flow_id = ? AND Document_Type_Id IN (?)`,
        [id, removedDocTypeIds]
      );
    }

    await conn.commit();
    return { flowId: id };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

async function deleteProcessFlow(id) {
  const [result] = await pool.query(
    `UPDATE process_flow SET is_deleted = 1 WHERE flow_id = ? AND is_deleted = 0`,
    [id]
  );
  return (result?.affectedRows || 0) > 0;
}

async function listProcessFlowCustomFields({ page = 1, limit = 20 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
  const offset = (safePage - 1) * safeLimit;

  const [rows] = await pool.query(
    `SELECT field_id AS fieldId,
            field_name AS fieldName,
            field_label AS fieldLabel,
            field_type AS fieldType,
            section_id AS sectionId,
            sort_order AS sortOrder,
            show_in_process_flow AS showInProcessFlow
     FROM custom_fields
     WHERE is_deleted = 0 AND is_active = 1 AND show_in_process_flow = 1
     ORDER BY sort_order ASC, field_id ASC
     LIMIT ? OFFSET ?`,
    [safeLimit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM custom_fields
     WHERE is_deleted = 0 AND is_active = 1 AND show_in_process_flow = 1`
  );
  const total = Number(countRows?.[0]?.total || 0);

  if (rows && rows.length > 0) {
    const fieldIds = rows.map((r) => r.fieldId).filter(Boolean);
    if (fieldIds.length > 0) {
      const [optRows] = await pool.query(
        `SELECT field_id AS fieldId, option_id AS optionId, option_label AS optionLabel
         FROM custom_field_options
         WHERE field_id IN (?) AND is_deleted = 0
         ORDER BY sort_order ASC, option_id ASC`,
        [fieldIds]
      );
      const optMap = new Map();
      for (const o of optRows || []) {
        if (!optMap.has(o.fieldId)) optMap.set(o.fieldId, []);
        optMap.get(o.fieldId).push({ optionId: o.optionId, optionLabel: o.optionLabel });
      }
      for (const r of rows) {
        r.options = optMap.get(r.fieldId) || [];
      }
    }
  }

  const formattedRows = (rows || []).map((row) => {
    let ef = row.enquiryFor;
    if (typeof ef === 'string') {
      try {
        ef = JSON.parse(ef);
      } catch {
        // keep as string
      }
    }
    const enquiryForText = Array.isArray(ef)
      ? ef.map((e) => e?.name).filter(Boolean).join(', ')
      : ef || '';
    return {
      ...row,
      enquiryFor: enquiryForText,
    };
  });

  return {
    data: formattedRows,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

module.exports = {
  listProcessFlows,
  listProcessFlowCustomFields,
  getProcessFlowById,
  createProcessFlow,
  updateProcessFlow,
  deleteProcessFlow,
};
