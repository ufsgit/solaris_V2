const { pool } = require('../../../../db');

function formatDateTimeDisplay(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function parseJsonField(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function mapAuditLogRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    userId: row.user_id !== null && row.user_id !== undefined ? Number(row.user_id) : null,
    userName: row.user_name || '',
    entityType: row.entity_type,
    entityId: Number(row.entity_id),
    action: row.action,
    oldDataJson: parseJsonField(row.old_data_json),
    newDataJson: parseJsonField(row.new_data_json),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    createdDate: formatDateTimeDisplay(row.created_at),
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted audit logs with optional search, filters, and pagination.
 */
async function getAuditLogs({
  search = '',
  entityType = '',
  action = '',
  isActive = null,
  companyId = null,
  userId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(entity_type LIKE ? OR action LIKE ? OR company_name LIKE ? OR user_name LIKE ? OR CAST(entity_id AS CHAR) LIKE ?)');
    params.push(term, term, term, term, term);
  }

  if (entityType && String(entityType).trim()) {
    conditions.push('entity_type = ?');
    params.push(String(entityType).trim());
  }

  if (action && String(action).trim()) {
    conditions.push('action = ?');
    params.push(String(action).trim());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (userId !== null && userId !== undefined && userId !== '') {
    conditions.push('user_id = ?');
    params.push(Number(userId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM audit_logs ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      user_id,
      user_name,
      entity_type,
      entity_id,
      action,
      old_data_json,
      new_data_json,
      is_active,
      created_at,
      updated_at
     FROM audit_logs
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapAuditLogRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted audit log by ID.
 */
async function getAuditLogById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      user_id,
      user_name,
      entity_type,
      entity_id,
      action,
      old_data_json,
      new_data_json,
      is_active,
      created_at,
      updated_at
     FROM audit_logs
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapAuditLogRow(rows[0]) : null;
}

function normalizeJsonInput(value, fieldName) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      return JSON.stringify(parsed);
    } catch {
      const err = new Error(`${fieldName} must be valid JSON.`);
      err.statusCode = 400;
      throw err;
    }
  }
  const err = new Error(`${fieldName} must be valid JSON.`);
  err.statusCode = 400;
  throw err;
}

function normalizeAndValidatePayload(payload = {}, user = null) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const rawUserId = payload.userId !== undefined ? payload.userId : (user?.userId ?? user?.id ?? null);
  const userId =
    rawUserId !== undefined && rawUserId !== null && rawUserId !== '' && Number(rawUserId) !== 0
      ? Number(rawUserId)
      : null;
  const rawUserName =
    payload.userName !== undefined ? payload.userName : (user?.userName ?? user?.user_name ?? null);
  const userName =
    typeof rawUserName === 'string' && rawUserName.trim() ? rawUserName.trim() : null;
  const entityType = String(payload.entityType || '').trim();
  const entityId = Number(payload.entityId);
  const action = String(payload.action || '').trim();
  const oldDataJson = normalizeJsonInput(payload.oldDataJson, 'oldDataJson');
  const newDataJson = normalizeJsonInput(payload.newDataJson, 'newDataJson');
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (userId !== null && (!Number.isInteger(userId) || userId <= 0)) {
    const err = new Error('userId must be a positive integer.');
    err.statusCode = 400;
    throw err;
  }
  if (!entityType || entityType.length > 100) {
    const err = new Error('Entity type is required (max 100 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(entityId) || entityId <= 0) {
    const err = new Error('Valid entityId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!action || action.length > 50) {
    const err = new Error('Action is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    userId,
    userName,
    entityType,
    entityId,
    action,
    oldDataJson,
    newDataJson,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId or userId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new audit log entry.
 */
async function createAuditLog(payload = {}, user = null) {
  const data = normalizeAndValidatePayload(payload, user);

  try {
    const [result] = await pool.query(
      `INSERT INTO audit_logs (
        company_id,
        company_name,
        user_id,
        user_name,
        entity_type,
        entity_id,
        action,
        old_data_json,
        new_data_json,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.companyName,
        data.userId,
        data.userName,
        data.entityType,
        data.entityId,
        data.action,
        data.oldDataJson,
        data.newDataJson,
        data.isActive,
      ]
    );
    return getAuditLogById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted audit log entry.
 */
async function updateAuditLog(id, payload = {}, user = null) {
  const existing = await getAuditLogById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload, user);

  try {
    await pool.query(
      `UPDATE audit_logs
       SET
        company_id = ?,
        company_name = ?,
        user_id = ?,
        user_name = ?,
        entity_type = ?,
        entity_id = ?,
        action = ?,
        old_data_json = ?,
        new_data_json = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        data.companyName,
        data.userId,
        data.userName,
        data.entityType,
        data.entityId,
        data.action,
        data.oldDataJson,
        data.newDataJson,
        data.isActive,
        Number(id),
      ]
    );
    return getAuditLogById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes an audit log entry by ID.
 */
async function deleteAuditLog(id) {
  const [result] = await pool.query(
    'UPDATE audit_logs SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getAuditLogs,
  getAuditLogById,
  createAuditLog,
  updateAuditLog,
  deleteAuditLog,
};
