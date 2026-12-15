const { pool } = require('../../../../db');

function mapStatusRow(row) {
  return {
    statusId: row.status_id,
    statusName: row.status_name || '',
    isFollow: Boolean(row.is_follow),
    isRemark: Boolean(row.is_remark),
    color: row.color || '#007bff',
    sequence: Number(row.sequence) || 0,
    isTransfer: Number(row.is_transfer) || 0,
    transferId: row.transfer_id ?? null,
    transferName: row.transfer_name || '',
    transDepartmentId: row.transfer_id ?? null,
    transDepartmentName: row.transfer_name || '',
    statusTypeId: row.status_type_id ?? null,
    statusTypeName: row.status_type_name || '',
    viewInId: row.view_in_id,
    viewInName: row.view_in_name || '',
    isActive: Boolean(row.is_active),
    isDeleted: Boolean(row.is_deleted),
  };
}

async function listStatuses(filters = {}) {
  const conditions = ['s.is_deleted = 0'];
  const params = [];

  if (filters.viewInId !== undefined && filters.viewInId !== null && filters.viewInId !== '') {
    conditions.push('s.view_in_id = ?');
    params.push(Number(filters.viewInId));
  }

  if (filters.statusTypeId !== undefined && filters.statusTypeId !== null && filters.statusTypeId !== '') {
    conditions.push('s.status_type_id = ?');
    params.push(Number(filters.statusTypeId));
  }

  if (filters.isActive !== undefined && filters.isActive !== null && filters.isActive !== '') {
    conditions.push('s.is_active = ?');
    params.push(filters.isActive === true || filters.isActive === 'true' || filters.isActive === '1' || filters.isActive === 1 ? 1 : 0);
  }

  if (filters.search && String(filters.search).trim()) {
    const term = `%${String(filters.search).trim()}%`;
    conditions.push('(s.status_name LIKE ? OR s.view_in_name LIKE ? OR s.status_type_name LIKE ? OR s.transfer_name LIKE ?)');
    params.push(term, term, term, term);
  }

  const sql = `
    SELECT
      s.status_id,
      s.status_name,
      s.is_follow,
      s.is_remark,
      s.color,
      s.sequence,
      s.is_transfer,
      s.transfer_id,
      COALESCE(d.department_name, s.transfer_name) AS transfer_name,
      s.status_type_id,
      COALESCE(st.status_type_name, s.status_type_name) AS status_type_name,
      s.view_in_id,
      COALESCE(svt.view_in_name, s.view_in_name) AS view_in_name,
      s.is_active,
      s.is_deleted
    FROM status s
    LEFT JOIN departments d ON d.department_id = s.transfer_id AND s.is_transfer = 1
    LEFT JOIN status_types st ON st.status_type_id = s.status_type_id
    LEFT JOIN status_view_types svt ON svt.view_in_id = s.view_in_id
    WHERE ${conditions.join(' AND ')}
    ORDER BY s.sequence ASC, s.status_id ASC
  `;

  const [rows] = await pool.query(sql, params);
  return rows.map(mapStatusRow);
}

async function getStatusById(statusId) {
  const [rows] = await pool.query(
    `SELECT
      s.status_id,
      s.status_name,
      s.is_follow,
      s.is_remark,
      s.color,
      s.sequence,
      s.is_transfer,
      s.transfer_id,
      COALESCE(d.department_name, s.transfer_name) AS transfer_name,
      s.status_type_id,
      COALESCE(st.status_type_name, s.status_type_name) AS status_type_name,
      s.view_in_id,
      COALESCE(svt.view_in_name, s.view_in_name) AS view_in_name,
      s.is_active,
      s.is_deleted
    FROM status s
    LEFT JOIN departments d ON d.department_id = s.transfer_id AND s.is_transfer = 1
    LEFT JOIN status_types st ON st.status_type_id = s.status_type_id
    LEFT JOIN status_view_types svt ON svt.view_in_id = s.view_in_id
    WHERE s.status_id = ? AND s.is_deleted = 0
    LIMIT 1`,
    [statusId]
  );

  return rows.length ? mapStatusRow(rows[0]) : null;
}

async function resolveStatusReferences(payload) {
  const viewInId = Number(payload.viewInId);
  if (!Number.isInteger(viewInId) || viewInId <= 0) {
    const err = new Error('View In is required.');
    err.statusCode = 400;
    throw err;
  }

  const [viewRows] = await pool.query(
    'SELECT view_in_id, view_in_name FROM status_view_types WHERE view_in_id = ? LIMIT 1',
    [viewInId]
  );
  if (!viewRows.length) {
    const err = new Error('Selected View In type does not exist.');
    err.statusCode = 400;
    throw err;
  }

  let statusTypeId = null;
  let statusTypeName = null;
  if (payload.statusTypeId !== null && payload.statusTypeId !== undefined && payload.statusTypeId !== '') {
    const parsedTypeId = Number(payload.statusTypeId);
    const [typeRows] = await pool.query(
      'SELECT status_type_id, status_type_name FROM status_types WHERE status_type_id = ? LIMIT 1',
      [parsedTypeId]
    );
    if (!typeRows.length) {
      const err = new Error('Selected Status Type does not exist.');
      err.statusCode = 400;
      throw err;
    }
    statusTypeId = typeRows[0].status_type_id;
    statusTypeName = typeRows[0].status_type_name;
  }

  const isTransfer = payload.isTransfer ? 1 : 0;
  let transDepartmentId = null;
  let transDepartmentName = null;

  if (isTransfer && payload.transDepartmentId !== null && payload.transDepartmentId !== undefined && payload.transDepartmentId !== '') {
    const parsedDeptId = Number(payload.transDepartmentId);
    const [deptRows] = await pool.query(
      'SELECT department_id, department_name FROM departments WHERE department_id = ? AND is_deleted = 0 LIMIT 1',
      [parsedDeptId]
    );
    if (!deptRows.length) {
      const err = new Error('Selected Transfer Department does not exist.');
      err.statusCode = 400;
      throw err;
    }
    transDepartmentId = deptRows[0].department_id;
    transDepartmentName = deptRows[0].department_name;
  }

  return {
    viewInId: viewRows[0].view_in_id,
    viewInName: viewRows[0].view_in_name,
    statusTypeId,
    statusTypeName,
    isTransfer,
    transDepartmentId,
    transDepartmentName,
  };
}

async function createStatus(payload) {
  const statusName = String(payload.statusName || '').trim();
  if (!statusName) {
    const err = new Error('Status name is required.');
    err.statusCode = 400;
    throw err;
  }

  const refs = await resolveStatusReferences(payload);
  const isFollow = payload.isFollow ? 1 : 0;
  const color = String(payload.color || '#007bff').trim() || '#007bff';
  const sequence = Number.isFinite(Number(payload.sequence)) ? Number(payload.sequence) : 0;
  const isActive = payload.isActive === undefined ? 1 : (payload.isActive ? 1 : 0);

  const [result] = await pool.query(
    `INSERT INTO status (
      status_name,
      is_follow,
      is_remark,
      color,
      sequence,
      is_transfer,
      transfer_id,
      transfer_name,
      status_type_id,
      status_type_name,
      view_in_id,
      view_in_name,
      is_active,
      is_deleted
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      statusName,
      isFollow,
      payload.isRemark ? 1 : 0,
      color,
      sequence,
      Number(payload.isTransfer) || 0,
      payload.transferId ? Number(payload.transferId) : null,
      payload.transferName ? String(payload.transferName).trim() : null,
      refs.statusTypeId,
      refs.statusTypeName,
      refs.viewInId,
      refs.viewInName,
      isActive,
    ]
  );

  return getStatusById(result.insertId);
}

async function updateStatus(statusId, payload) {
  const existing = await getStatusById(statusId);
  if (!existing) return null;

  const statusName = String(payload.statusName || '').trim();
  if (!statusName) {
    const err = new Error('Status name is required.');
    err.statusCode = 400;
    throw err;
  }

  const refs = await resolveStatusReferences(payload);
  const isFollow = payload.isFollow ? 1 : 0;
  const color = String(payload.color || '#007bff').trim() || '#007bff';
  const sequence = Number.isFinite(Number(payload.sequence)) ? Number(payload.sequence) : 0;
  const isActive = payload.isActive === undefined ? (existing.isActive ? 1 : 0) : (payload.isActive ? 1 : 0);

  await pool.query(
    `UPDATE status SET
      status_name = ?,
      is_follow = ?,
      is_remark = ?,
      color = ?,
      sequence = ?,
      is_transfer = ?,
      transfer_id = ?,
      transfer_name = ?,
      status_type_id = ?,
      status_type_name = ?,
      view_in_id = ?,
      view_in_name = ?,
      is_active = ?
    WHERE status_id = ? AND is_deleted = 0`,
    [
      statusName,
      isFollow,
      payload.isRemark ? 1 : 0,
      color,
      sequence,
      Number(payload.isTransfer) || 0,
      payload.transferId ? Number(payload.transferId) : null,
      payload.transferName ? String(payload.transferName).trim() : null,
      refs.statusTypeId,
      refs.statusTypeName,
      refs.viewInId,
      refs.viewInName,
      isActive,
      statusId,
    ]
  );

  return getStatusById(statusId);
}

async function toggleStatusActive(statusId, isActive) {
  const existing = await getStatusById(statusId);
  if (!existing) return null;

  await pool.query(
    'UPDATE status SET is_active = ? WHERE status_id = ? AND is_deleted = 0',
    [isActive ? 1 : 0, statusId]
  );

  return getStatusById(statusId);
}

async function deleteStatus(statusId) {
  const [result] = await pool.query(
    'UPDATE status SET is_deleted = 1 WHERE status_id = ? AND is_deleted = 0',
    [statusId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listStatuses,
  getStatusById,
  createStatus,
  updateStatus,
  toggleStatusActive,
  deleteStatus,
};
