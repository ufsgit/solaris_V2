const { pool } = require('../../../../db');

function formatDateDisplay(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatDateIso(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function mapTaskRow(row) {
  const taskName = row.task_type_name || row.description || `Task #${row.task_id}`;
  const toUserName = row.resolved_to_user_name || row.to_user_name || '';
  const taskStatusName = row.resolved_task_status_name || row.task_status_name || '';

  return {
    id: row.task_id,
    taskId: row.task_id,
    leadId: row.lead_id ?? null,
    leadName: row.lead_name || '',
    phone: row.phone || '',
    enquiryForId: row.enquiry_for_id ?? null,
    enquiryForName: row.enquiry_for_name || '',
    taskName,
    taskTypeId: row.task_type_id ?? null,
    taskTypeName: row.task_type_name || '',
    taskStatusId: row.task_status_id ?? null,
    taskStatusName,
    isFollow: Number(row.is_follow ?? 0),
    description: row.description || '',
    taskStartDate: formatDateIso(row.task_start_date || row.task_date),
    taskStartDateDisplay: formatDateDisplay(row.task_start_date || row.task_date),
    toUserId: row.to_user_id ?? null,
    toUserName,
    actionRequired: toUserName || row.description || '—',
    createdById: row.created_by_id ?? null,
    createdByName: row.created_by_name || '',
    createdAt: row.created_at,
    createdDate: formatDateDisplay(row.created_at),
  };
}

async function resolveTaskStatus(taskStatusId, fallbackName = '') {
  if (taskStatusId) {
    const [rows] = await pool.query(
      'SELECT status_id, status_name FROM status WHERE status_id = ? AND is_deleted = 0 LIMIT 1',
      [Number(taskStatusId)]
    );
    if (rows.length) {
      return {
        taskStatusId: rows[0].status_id,
        taskStatusName: rows[0].status_name,
      };
    }
  }
  return {
    taskStatusId: taskStatusId ? Number(taskStatusId) : null,
    taskStatusName: fallbackName ? String(fallbackName).trim() : null,
  };
}

async function resolveAssignedUser(toUserId, fallbackName = '') {
  if (toUserId) {
    const [rows] = await pool.query(
      'SELECT user_id, user_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
      [Number(toUserId)]
    );
    if (rows.length) {
      return {
        toUserId: rows[0].user_id,
        toUserName: rows[0].user_name,
      };
    }
  }
  return {
    toUserId: toUserId ? Number(toUserId) : null,
    toUserName: fallbackName ? String(fallbackName).trim() : null,
  };
}

async function listTasks({ search = '', taskStatusId = null, isFollow = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(task_type_name LIKE ? OR to_user_name LIKE ? OR lead_name LIKE ? OR phone LIKE ?)');
    params.push(term, term, term, term);
  }

  const parsedStatusId = Number(taskStatusId);
  if (Number.isInteger(parsedStatusId) && parsedStatusId > 0) {
    conditions.push('task_status_id = ?');
    params.push(parsedStatusId);
  }

  if (isFollow === 0 || isFollow === 1) {
    conditions.push('is_follow = ?');
    params.push(isFollow);
  }

  const whereSql = conditions.join(' AND ');
  const [[[countRow]], [rows]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total FROM task WHERE ${whereSql}`, params),
    pool.query(
      `SELECT
        task_id,
        lead_id,
        lead_name,
        phone,
        enquiry_for_id,
        enquiry_for_name,
        task_type_id,
        task_type_name,
        task_status_id,
        task_status_name,
        is_follow,
        description,
        to_user_id,
        to_user_name,
        task_date,
        task_start_date,
        created_at
      FROM task
      WHERE ${whereSql}
      ORDER BY task_id DESC
      LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    ),
  ]);

  const total = Number(countRow?.total || 0);
  return {
    data: (rows || []).map(mapTaskRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

async function listTasksByLeadId(leadId, { search = '', isFollow = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0', 'lead_id = ?'];
  const params = [Number(leadId)];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(to_user_name LIKE ? OR task_status_name LIKE ?)');
    params.push(term, term);
  }

  if (isFollow === 0 || isFollow === 1) {
    conditions.push('is_follow = ?');
    params.push(isFollow);
  }

  const whereSql = conditions.join(' AND ');
  const [[[countRow]], [rows]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total FROM task WHERE ${whereSql}`, params),
    pool.query(
      `SELECT
        task_id,
        lead_id,
        lead_name,
        phone,
        enquiry_for_id,
        enquiry_for_name,
        task_type_id,
        task_type_name,
        task_status_id,
        task_status_name,
        is_follow,
        description,
        to_user_id,
        to_user_name,
        task_date,
        task_start_date,
        created_at
      FROM task
      WHERE ${whereSql}
      ORDER BY task_id DESC
      LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    ),
  ]);

  const total = Number(countRow?.total || 0);
  const data = (rows || []).map((row) => {
    const toUserName = row.to_user_name || '';
    const taskStatusName = row.task_status_name || '';

    return {
      id: row.task_id,
      taskId: row.task_id,
      leadId: row.lead_id ?? null,
      leadName: row.lead_name || '',
      phone: row.phone || '',
      enquiryForId: row.enquiry_for_id ?? null,
      enquiryForName: row.enquiry_for_name || '',
      taskName: row.task_type_name || row.description || `Task #${row.task_id}`,
      taskTypeId: row.task_type_id ?? null,
      taskTypeName: row.task_type_name || '',
      taskStatusId: row.task_status_id ?? null,
      taskStatusName,
      isFollow: Number(row.is_follow ?? 0),
      description: row.description || '',
      taskStartDate: formatDateIso(row.task_start_date || row.task_date),
      taskStartDateDisplay: formatDateDisplay(row.task_start_date || row.task_date),
      toUserId: row.to_user_id ?? null,
      toUserName,
      actionRequired: toUserName || row.description || '—',
      createdAt: row.created_at,
      createdDate: formatDateDisplay(row.created_at),
    };
  });

  return {
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

async function getTaskById(taskId) {
  const [rows] = await pool.query(
    `SELECT
      t.task_id,
      t.task_type_id,
      t.task_type_name,
      t.task_status_id,
      t.task_status_name,
      t.is_follow,
      s.status_name AS resolved_task_status_name,
      t.lead_id,
      t.lead_name,
      COALESCE(NULLIF(t.phone, ''), l.phone) AS phone,
      t.enquiry_for_id,
      t.enquiry_for_name,
      t.next_followup_date,
      t.remark,
      t.description,
      t.to_user_id,
      t.to_user_name,
      u.user_name AS resolved_to_user_name,
      t.created_by_id,
      t.created_by_name,
      t.task_date,
      t.task_start_date,
      t.created_at
    FROM task t
    LEFT JOIN status s ON s.status_id = t.task_status_id
    LEFT JOIN users u ON u.user_id = t.to_user_id
    LEFT JOIN leads l ON l.lead_id = t.lead_id
    WHERE t.task_id = ? AND t.is_deleted = 0
    LIMIT 1`,
    [taskId]
  );
  return rows?.length ? mapTaskRow(rows[0]) : null;
}

async function createTask(payload = {}, user = null) {
  const taskName = String(payload.taskName || '').trim();
  if (!taskName) {
    const err = new Error('Task Name is required.');
    err.statusCode = 400;
    throw err;
  }

  const [statusRef, userRef] = await Promise.all([
    resolveTaskStatus(payload.taskStatusId, payload.taskStatusName),
    resolveAssignedUser(payload.toUserId, payload.toUserName),
  ]);

  const leadId = payload.leadId ? Number(payload.leadId) : null;
  const leadName = payload.leadName ? String(payload.leadName).trim() : null;
  let phone = payload.phone
    ? String(payload.phone).trim()
    : payload.phoneNumber
      ? String(payload.phoneNumber).trim()
      : null;
  const taskTypeId = payload.taskTypeId ? Number(payload.taskTypeId) : null;
  let enquiryForId = payload.enquiryForId ? Number(payload.enquiryForId) : null;
  let enquiryFor = payload.enquiryForName
    ? String(payload.enquiryForName).trim()
    : payload.enquiryFor
      ? String(payload.enquiryFor).trim()
      : null;
  let taskTypeColor = payload.taskTypeColor || '#000000';
  let companyId = payload.companyId ? Number(payload.companyId) : null;
  let companyName = payload.companyName ? String(payload.companyName).trim() : null;
  let branchId = payload.branchId ? Number(payload.branchId) : null;
  let branchName = payload.branchName ? String(payload.branchName).trim() : null;
  let departmentId = payload.departmentId ? Number(payload.departmentId) : null;
  let departmentName = payload.departmentName ? String(payload.departmentName).trim() : null;

  if (leadId && (!enquiryFor || !enquiryForId || !phone)) {
    const [[leadRow]] = await pool.query(
      'SELECT phone, enquiry_for_id, enquiry_for_name FROM leads WHERE lead_id = ? AND is_deleted = 0 LIMIT 1',
      [leadId]
    );
    if (leadRow) {
      if (!phone && leadRow.phone) phone = leadRow.phone;
      if (!enquiryForId && leadRow.enquiry_for_id) enquiryForId = leadRow.enquiry_for_id;
      if (!enquiryFor && leadRow.enquiry_for_name) enquiryFor = leadRow.enquiry_for_name;
    }
  }

  if (taskTypeId) {
    const [[ttRow]] = await pool.query(
      'SELECT color, default_status_id, default_status_name FROM task_type WHERE task_type_id = ? AND is_deleted = 0 LIMIT 1',
      [taskTypeId]
    );
    if (ttRow?.color) taskTypeColor = ttRow.color;
    if (!payload.taskStatusId && ttRow?.default_status_id) {
      statusRef.taskStatusId = ttRow.default_status_id;
      statusRef.taskStatusName = ttRow.default_status_name || null;
    }
  }

  if (userRef.toUserId && (!companyId || !branchId || !departmentId)) {
    const [[uRow]] = await pool.query(
      'SELECT company_id, company_name, branch_id, branch_name, department_id, department_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
      [userRef.toUserId]
    );
    if (uRow) {
      companyId = companyId ?? uRow.company_id ?? null;
      companyName = companyName || uRow.company_name || null;
      branchId = branchId ?? uRow.branch_id ?? null;
      branchName = branchName || uRow.branch_name || null;
      departmentId = departmentId ?? uRow.department_id ?? null;
      departmentName = departmentName || uRow.department_name || null;
    }
  }

  let isFollow =
    payload.isFollow !== undefined && payload.isFollow !== null
      ? Number(Boolean(Number(payload.isFollow)))
      : null;
  if (isFollow === null && statusRef.taskStatusId) {
    const [[sRow]] = await pool.query(
      'SELECT is_follow FROM status WHERE status_id = ? AND is_deleted = 0 LIMIT 1',
      [statusRef.taskStatusId]
    );
    isFollow = Number(Boolean(Number(sRow?.is_follow ?? 0)));
  }
  isFollow = isFollow ?? 0;

  const startDate = formatDateIso(payload.taskStartDate || payload.taskDate) || formatDateIso(new Date());
  const description = payload.description ? String(payload.description).trim() : null;
  const createdById = user?.userId || user?.id || null;
  const createdByName = user?.userName || user?.username || null;

  const [result] = await pool.query(
    `INSERT INTO task (
      lead_id,
      lead_name,
      phone,
      enquiry_for_id,
      enquiry_for_name,
      task_type_id,
      task_type_name,
      task_type_color,
      task_status_id,
      task_status_name,
      is_follow,
      description,
      company_id,
      company_name,
      branch_id,
      branch_name,
      department_id,
      department_name,
      to_user_id,
      to_user_name,
      created_by_id,
      created_by_name,
      task_date,
      task_time,
      task_start_date,
      task_start_time,
      is_active,
      is_deleted
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURTIME(), ?, CURTIME(), 1, 0)`,
    [
      leadId,
      leadName,
      phone,
      enquiryForId,
      enquiryFor,
      taskTypeId,
      taskName,
      taskTypeColor,
      statusRef.taskStatusId,
      statusRef.taskStatusName,
      isFollow,
      description,
      companyId,
      companyName,
      branchId,
      branchName,
      departmentId,
      departmentName,
      userRef.toUserId,
      userRef.toUserName,
      createdById,
      createdByName,
      startDate,
      startDate,
    ]
  );

  return getTaskById(result.insertId);
}

async function updateTask(taskId, payload = {}) {
  const existing = await getTaskById(taskId);
  if (!existing) return null;

  const taskName = String(payload.taskName || '').trim();
  if (!taskName) {
    const err = new Error('Task Name is required.');
    err.statusCode = 400;
    throw err;
  }

  const [statusRef, userRef] = await Promise.all([
    resolveTaskStatus(payload.taskStatusId, payload.taskStatusName),
    resolveAssignedUser(payload.toUserId, payload.toUserName),
  ]);

  let isFollow =
    payload.isFollow !== undefined && payload.isFollow !== null
      ? Number(Boolean(Number(payload.isFollow)))
      : null;
  if (isFollow === null && statusRef.taskStatusId) {
    const [[sRow]] = await pool.query(
      'SELECT is_follow FROM status WHERE status_id = ? AND is_deleted = 0 LIMIT 1',
      [statusRef.taskStatusId]
    );
    isFollow = Number(Boolean(Number(sRow?.is_follow ?? 0)));
  }
  isFollow = isFollow ?? 0;

  const startDate = formatDateIso(payload.taskStartDate || payload.taskDate) || formatDateIso(new Date());
  const description = payload.description ? String(payload.description).trim() : null;

  await pool.query(
    `UPDATE task SET
      task_type_name = ?,
      task_status_id = ?,
      task_status_name = ?,
      description = ?,
      to_user_id = ?,
      to_user_name = ?,
      task_date = ?,
      task_start_date = ?
    WHERE task_id = ? AND is_deleted = 0`,
    [
      taskName,
      statusRef.taskStatusId,
      statusRef.taskStatusName,
      description,
      userRef.toUserId,
      userRef.toUserName,
      startDate,
      startDate,
      taskId,
    ]
  );

  return getTaskById(taskId);
}

async function deleteTask(taskId) {
  const [result] = await pool.query(
    'UPDATE task SET is_deleted = 1 WHERE task_id = ? AND is_deleted = 0',
    [taskId]
  );
  return (result?.affectedRows || 0) > 0;
}

async function saveTaskFollowup(taskId, payload = {}, user = null) {
  const existingTask = await getTaskById(taskId);
  if (!existingTask) {
    return null;
  }

  const { taskStatusId, taskStatusName } = await resolveTaskStatus(
    payload.taskStatusId,
    payload.taskStatusName
  );
  if (!taskStatusId) {
    throw new Error('taskStatusId is required');
  }

  const nextFollowupDate = payload.nextFollowupDate || null;
  const remark = payload.remark ?? null;
  const phone = (payload.phone ? String(payload.phone).trim() : '') || existingTask.phone || null;
  const location = payload.location ?? existingTask.location ?? null;
  const description = payload.description ?? existingTask.description ?? null;
  const byUserId = user?.userId ?? user?.user_id ?? payload.byUserId ?? null;
  const byUserName = user?.name ?? user?.userName ?? payload.byUserName ?? '';

  const [followupResult] = await pool.query(
    `INSERT INTO task_followup (
      task_id, lead_id, lead_name, phone, enquiry_for_id, enquiry_for_name,
      task_type_id, task_type_name, task_status_id, task_status_name,
      company_id, company_name, branch_id, branch_name, department_id, department_name,
      by_user_id, by_user_name, date_time, next_followup_date, location, description, remark, is_deleted
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?, 0)`,
    [
      existingTask.taskId,
      existingTask.leadId ?? null,
      existingTask.leadName ?? '',
      phone,
      existingTask.enquiryForId ?? null,
      existingTask.enquiryForName ?? '',
      existingTask.taskTypeId ?? null,
      existingTask.taskTypeName ?? '',
      taskStatusId,
      taskStatusName ?? '',
      existingTask.companyId ?? null,
      existingTask.companyName ?? '',
      existingTask.branchId ?? null,
      existingTask.branchName ?? '',
      existingTask.departmentId ?? null,
      existingTask.departmentName ?? '',
      byUserId,
      byUserName,
      nextFollowupDate,
      location,
      description,
      remark,
    ]
  );

  let followupIsFollow =
    payload.isFollow !== undefined && payload.isFollow !== null
      ? Number(Boolean(Number(payload.isFollow)))
      : null;
  if (followupIsFollow === null) {
    const [[sRow]] = await pool.query(
      'SELECT is_follow FROM status WHERE status_id = ? AND is_deleted = 0 LIMIT 1',
      [taskStatusId]
    );
    followupIsFollow = Number(Boolean(Number(sRow?.is_follow ?? 0)));
  }

  await pool.query(
    `UPDATE task
     SET task_status_id = ?,
         task_status_name = ?,
         is_follow = ?,
         remark = ?,
         next_followup_date = ?,
         phone = COALESCE(NULLIF(phone, ''), ?)
     WHERE task_id = ? AND is_deleted = 0`,
    [taskStatusId, taskStatusName ?? '', followupIsFollow, remark, nextFollowupDate, phone, taskId]
  );

  if (existingTask.leadId) {
    const leadUpdates = [];
    const leadParams = [];

    if (Number(payload.updateInLeadStatus) === 1 && payload.leadStatusId) {
      const leadStatusId = Number(payload.leadStatusId);
      const [[leadStatusRow]] = await pool.query(
        `SELECT s.status_id, s.status_name, s.is_follow, COALESCE(NULLIF(s.color, ''), '#000000') AS color,
                s.status_type_id, st.status_type_name
         FROM status s
         LEFT JOIN status_types st ON st.status_type_id = s.status_type_id
         WHERE s.status_id = ? AND s.is_deleted = 0
         LIMIT 1`,
        [leadStatusId]
      );

      leadUpdates.push('status_id = ?', 'status_name = ?');
      leadParams.push(leadStatusId, leadStatusRow?.status_name || payload.leadStatusName || '');

      if (leadStatusRow) {
        const statusTypeId = leadStatusRow.status_type_id ?? null;
        const statusTypeName = leadStatusRow.status_type_name ?? null;
        leadUpdates.push('is_follow = ?', 'color = ?', 'status_type_id = ?', 'status_type_name = ?');
        leadParams.push(
          Number(Boolean(Number(leadStatusRow.is_follow ?? 0))),
          leadStatusRow.color || '#000000',
          statusTypeId,
          statusTypeName
        );

        const typeNum = Number(statusTypeId) || 0;
        const actorId = byUserId ?? null;
        const actorName = byUserName || '';
        if (typeNum === 1) {
          leadUpdates.push(
            'sale_won_date = NOW()',
            'sale_won_by_id = ?',
            'sale_won_by_name = ?',
            'current_sale_status = ?',
            'current_sale_status_by_id = ?',
            'current_sale_status_by_name = ?'
          );
          leadParams.push(actorId, actorName, '1', actorId, actorName);
        } else if (typeNum === 2) {
          leadUpdates.push(
            'sale_lost_date = NOW()',
            'sale_lost_by_id = ?',
            'sale_lost_by_name = ?',
            'current_sale_status = ?',
            'current_sale_status_by_id = ?',
            'current_sale_status_by_name = ?'
          );
          leadParams.push(actorId, actorName, '2', actorId, actorName);
        } else if (typeNum === 3) {
          leadUpdates.push(
            'sale_completed_date = NOW()',
            'sale_completed_by_id = ?',
            'sale_completed_by_name = ?',
            'current_sale_status = ?',
            'current_sale_status_by_id = ?',
            'current_sale_status_by_name = ?'
          );
          leadParams.push(actorId, actorName, '3', actorId, actorName);
        } else {
          leadUpdates.push(
            'current_sale_status = ?',
            'current_sale_status_by_id = ?',
            'current_sale_status_by_name = ?'
          );
          leadParams.push('0', actorId, actorName);
        }
      }
    }

    const customFieldUpdates = Array.isArray(payload.customFieldUpdates)
      ? payload.customFieldUpdates
      : [];
    if (customFieldUpdates.length > 0) {
      const fieldIds = customFieldUpdates
        .map((f) => Number(f.customFieldId))
        .filter((id) => Number.isInteger(id) && id > 0);

      if (fieldIds.length > 0) {
        const [cfRows] = await pool.query(
          `SELECT field_id AS fieldId, field_name AS fieldName, update_in_task AS updateInTask
           FROM custom_fields
           WHERE field_id IN (?) AND is_deleted = 0`,
          [fieldIds]
        );
        const cfMap = new Map(cfRows.map((r) => [Number(r.fieldId), r]));

        for (const item of customFieldUpdates) {
          const cf = cfMap.get(Number(item.customFieldId));
          if (!cf || !cf.fieldName) continue;
          const safeCol = String(cf.fieldName).replace(/[^a-zA-Z0-9_]/g, '');
          if (!safeCol) continue;

          if (item.optionId !== undefined) {
            leadUpdates.push(`\`${safeCol}_option_id\` = ?`);
            leadParams.push(item.optionId === null || item.optionId === '' ? null : String(item.optionId));
          }
          if (item.value !== undefined) {
            leadUpdates.push(`\`${safeCol}\` = ?`);
            leadParams.push(item.value === null || item.value === '' ? null : item.value);
          }
        }
      }
    }

    if (leadUpdates.length > 0) {
      leadParams.push(existingTask.leadId);
      await pool.query(
        `UPDATE leads SET ${leadUpdates.join(', ')} WHERE lead_id = ? AND is_deleted = 0`,
        leadParams
      );
    }
  }

  const nextTasks = Array.isArray(payload.nextTasks) ? payload.nextTasks : [];
  const createdNextTasks = [];
  for (const nt of nextTasks) {
    if (!nt?.taskTypeId) continue;
    const created = await createTask(
      {
        leadId: existingTask.leadId ?? null,
        leadName: existingTask.leadName ?? '',
        phone,
        enquiryForId: existingTask.enquiryForId ?? null,
        enquiryFor: existingTask.enquiryForName ?? '',
        taskName: nt.taskName ?? nt.taskTypeName ?? '',
        taskTypeId: nt.taskTypeId,
        taskTypeName: nt.taskName ?? nt.taskTypeName ?? '',
        companyId: nt.companyId ?? existingTask.companyId ?? null,
        companyName: nt.companyName ?? existingTask.companyName ?? '',
        branchId: nt.branchId ?? existingTask.branchId ?? null,
        branchName: nt.branchName ?? existingTask.branchName ?? '',
        departmentId: nt.departmentId ?? existingTask.departmentId ?? null,
        departmentName: nt.departmentName ?? existingTask.departmentName ?? '',
        toUserId: nt.userId ?? existingTask.toUserId ?? null,
        toUserName: nt.userName ?? existingTask.toUserName ?? '',
        description: nt.description ?? description ?? '',
        taskDate: nextFollowupDate || undefined,
      },
      user
    );
    if (created) createdNextTasks.push(created);
  }

  const updatedTask = await getTaskById(taskId);
  return {
    followupId: followupResult.insertId,
    task: updatedTask,
    createdNextTasks,
  };
}

module.exports = {
  listTasks,
  listTasksByLeadId,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  saveTaskFollowup,
};
