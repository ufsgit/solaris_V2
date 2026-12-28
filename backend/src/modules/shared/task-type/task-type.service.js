const { pool } = require('../../../../db');

function parseJsonField(raw, fallback = []) {
  if (!raw) return fallback;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function mapTaskTypeRow(r) {
  const statuses = parseJsonField(r.statuses, []);
  return {
    id: r.task_type_id,
    name: r.task_type_name,
    icon: r.icon,
    color: r.color,
    orderBy: r.sort_order,
    statusId: r.default_status_id,
    statusName: r.default_status_name,
    companyId: r.company_id ?? null,
    companyName: r.company_name ?? null,
    branchId: r.branch_id ?? null,
    branchName: r.branch_name ?? null,
    departmentId: r.department_id ?? null,
    departmentName: r.department_name ?? null,
    duration: r.duration,
    description: r.description,
    locationTracking: Boolean(r.location_tracking),
    manualCreation: Boolean(r.manual_creation),
    dailyTarget: r.daily_target,
    monthlyTarget: r.monthly_target,
    statuses,
    managedStatusIds: Array.isArray(statuses) ? statuses.map((s) => Number(s?.id ?? s)) : [],
  };
}

async function listTaskTypes({ search = '', page = 1, limit = 15 } = {}) {
  const offset = (page - 1) * limit;
  const searchTerm = search ? `%${search.trim()}%` : null;

  const whereClauses = ['is_deleted = 0'];
  const params = [];

  if (searchTerm) {
    whereClauses.push('(task_type_name LIKE ? OR default_status_name LIKE ?)');
    params.push(searchTerm, searchTerm);
  }

  const whereSql = whereClauses.join(' AND ');

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM task_type WHERE ${whereSql}`,
    params
  );

  const [rows] = await pool.query(
    `SELECT
       task_type_id,
       task_type_name,
       icon,
       color,
       sort_order,
       default_status_id,
       default_status_name,
       statuses,
       company_id,
       company_name,
       branch_id,
       branch_name,
       department_id,
       department_name,
       duration,
       location_tracking,
       description,
       manual_creation,
       daily_target,
       monthly_target
     FROM task_type
     WHERE ${whereSql}
     ORDER BY sort_order ASC, task_type_id DESC
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), Number(offset)]
  );

  return {
    items: rows.map(mapTaskTypeRow),
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total: Number(total),
      totalPages: Math.max(1, Math.ceil(Number(total) / Number(limit))),
    },
  };
}

async function getTaskTypeById(id) {
  const [[row]] = await pool.query(
    `SELECT
       task_type_id,
       task_type_name,
       icon,
       color,
       sort_order,
       default_status_id,
       default_status_name,
       statuses,
       company_id,
       company_name,
       branch_id,
       branch_name,
       department_id,
       department_name,
       duration,
       location_tracking,
       description,
       manual_creation,
       daily_target,
       monthly_target
     FROM task_type
     WHERE task_type_id = ? AND is_deleted = 0
     LIMIT 1`,
    [id]
  );

  return row ? mapTaskTypeRow(row) : null;
}

async function createTaskType(payload) {
  const companies = payload.companyId
    ? [{ id: payload.companyId, name: payload.companyName || '' }]
    : [];
  const branches = payload.branchId
    ? [{ id: payload.branchId, name: payload.branchName || '' }]
    : [];
  const departments = payload.departmentId
    ? [{ id: payload.departmentId, name: payload.departmentName || '' }]
    : [];
  const statuses = Array.isArray(payload.statuses) ? payload.statuses : [];

  const [result] = await pool.query(
    `INSERT INTO task_type (
       task_type_name,
       icon,
       color,
       sort_order,
       default_status_id,
       default_status_name,
       statuses,
       company_id,
       company_name,
       branch_id,
       branch_name,
       department_id,
       department_name,
       duration,
       location_tracking,
       description,
       manual_creation,
       daily_target,
       monthly_target,
       is_active,
       is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`,
    [
      payload.name,
      payload.icon || null,
      payload.color || '#000000',
      Number(payload.orderBy ?? 0),
      payload.statusId ?? null,
      payload.statusName || null,
      JSON.stringify(statuses),
      payload.companyId ?? null,
      payload.companyName || null,
      payload.branchId ?? null,
      payload.branchName || null,
      payload.departmentId ?? null,
      payload.departmentName || null,
      Number(payload.duration ?? 0),
      payload.locationTracking ? 1 : 0,
      payload.description || null,
      payload.manualCreation ? 1 : 0,
      Number(payload.dailyTarget ?? 0),
      Number(payload.monthlyTarget ?? 0),
    ]
  );

  return { id: result.insertId };
}

async function updateTaskType(id, payload) {
  const companies = payload.companyId
    ? [{ id: payload.companyId, name: payload.companyName || '' }]
    : [];
  const branches = payload.branchId
    ? [{ id: payload.branchId, name: payload.branchName || '' }]
    : [];
  const departments = payload.departmentId
    ? [{ id: payload.departmentId, name: payload.departmentName || '' }]
    : [];
  const statuses = Array.isArray(payload.statuses) ? payload.statuses : [];

  const [result] = await pool.query(
    `UPDATE task_type SET
       task_type_name = ?,
       icon = ?,
       color = ?,
       sort_order = ?,
       default_status_id = ?,
       default_status_name = ?,
       statuses = ?,
       company_id = ?,
       company_name = ?,
       branch_id = ?,
       branch_name = ?,
       department_id = ?,
       department_name = ?,
       duration = ?,
       location_tracking = ?,
       description = ?,
       manual_creation = ?,
       daily_target = ?,
       monthly_target = ?
     WHERE task_type_id = ? AND is_deleted = 0`,
    [
      payload.name,
      payload.icon || null,
      payload.color || '#000000',
      Number(payload.orderBy ?? 0),
      payload.statusId ?? null,
      payload.statusName || null,
      JSON.stringify(statuses),
      payload.companyId ?? null,
      payload.companyName || null,
      payload.branchId ?? null,
      payload.branchName || null,
      payload.departmentId ?? null,
      payload.departmentName || null,
      Number(payload.duration ?? 0),
      payload.locationTracking ? 1 : 0,
      payload.description || null,
      payload.manualCreation ? 1 : 0,
      Number(payload.dailyTarget ?? 0),
      Number(payload.monthlyTarget ?? 0),
      id,
    ]
  );

  return result.affectedRows > 0;
}

async function deleteTaskType(id) {
  const [result] = await pool.query(
    `UPDATE task_type SET is_deleted = 1 WHERE task_type_id = ? AND is_deleted = 0`,
    [id]
  );
  return result.affectedRows > 0;
}

async function getTaskTypeStatuses(taskTypeId) {
  const [[row]] = await pool.query(
    `SELECT statuses
     FROM task_type
     WHERE task_type_id = ? AND is_deleted = 0
     LIMIT 1`,
    [taskTypeId]
  );
  if (!row) return null;

  const statuses = parseJsonField(row.statuses, []);
  return Array.isArray(statuses) ? statuses : [];
}

module.exports = {
  listTaskTypes,
  getTaskTypeById,
  getTaskTypeStatuses,
  createTaskType,
  updateTaskType,
  deleteTaskType,
};
