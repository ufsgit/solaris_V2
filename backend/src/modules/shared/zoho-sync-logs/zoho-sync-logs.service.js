const { pool } = require('../../../../db');

const VALID_SYNC_STATUSES = ['PENDING', 'IN_PROGRESS', 'SYNCED', 'FAILED'];

function toMySqlDateTime(value) {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 19).replace('T', ' ');
}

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

function mapZohoSyncLogRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    entityType: row.entity_type || '',
    localId: Number(row.local_id),
    zohoId: row.zoho_id || '',
    syncStatus: row.sync_status || 'PENDING',
    lastSyncedAt: row.last_synced_at || null,
    lastSyncedAtDisplay: formatDateTimeDisplay(row.last_synced_at),
    errorMessage: row.error_message || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted Zoho sync logs with optional search, syncStatus, entityType, active, companyId filters, and pagination.
 */
async function getZohoSyncLogs({
  search = '',
  syncStatus = '',
  entityType = '',
  isActive = null,
  companyId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['zsl.is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push(
      '(zsl.entity_type LIKE ? OR zsl.zoho_id LIKE ? OR zsl.error_message LIKE ? OR c.company_name LIKE ? OR CAST(zsl.local_id AS CHAR) LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  if (syncStatus && String(syncStatus).trim() && String(syncStatus).trim().toUpperCase() !== 'ALL') {
    conditions.push('zsl.sync_status = ?');
    params.push(String(syncStatus).trim().toUpperCase());
  }

  if (entityType && String(entityType).trim()) {
    conditions.push('zsl.entity_type = ?');
    params.push(String(entityType).trim());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('zsl.is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('zsl.company_id = ?');
    params.push(Number(companyId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM zoho_sync_logs zsl
     LEFT JOIN companies c ON c.company_id = zsl.company_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      zsl.id,
      zsl.company_id,
      c.company_name,
      zsl.entity_type,
      zsl.local_id,
      zsl.zoho_id,
      zsl.sync_status,
      zsl.last_synced_at,
      zsl.error_message,
      zsl.is_active,
      zsl.created_at,
      zsl.updated_at
     FROM zoho_sync_logs zsl
     LEFT JOIN companies c ON c.company_id = zsl.company_id
     ${whereClause}
     ORDER BY zsl.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapZohoSyncLogRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted Zoho sync log by ID.
 */
async function getZohoSyncLogById(id) {
  const [rows] = await pool.query(
    `SELECT
      zsl.id,
      zsl.company_id,
      c.company_name,
      zsl.entity_type,
      zsl.local_id,
      zsl.zoho_id,
      zsl.sync_status,
      zsl.last_synced_at,
      zsl.error_message,
      zsl.is_active,
      zsl.created_at,
      zsl.updated_at
     FROM zoho_sync_logs zsl
     LEFT JOIN companies c ON c.company_id = zsl.company_id
     WHERE zsl.id = ? AND zsl.is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapZohoSyncLogRow(rows[0]) : null;
}

/**
 * Creates a new Zoho sync log record.
 */
async function createZohoSyncLog(payload = {}) {
  const companyId = Number(payload.companyId);
  const entityType = typeof payload.entityType === 'string' ? payload.entityType.trim() : '';
  const localId = Number(payload.localId);
  const zohoId =
    typeof payload.zohoId === 'string' && payload.zohoId.trim() ? payload.zohoId.trim() : null;
  const syncStatus = payload.syncStatus
    ? String(payload.syncStatus).trim().toUpperCase()
    : 'PENDING';
  let lastSyncedAt = payload.lastSyncedAt ? toMySqlDateTime(payload.lastSyncedAt) : null;
  if (!lastSyncedAt && syncStatus === 'SYNCED') {
    lastSyncedAt = toMySqlDateTime(new Date());
  }
  const errorMessage =
    typeof payload.errorMessage === 'string' && payload.errorMessage.trim()
      ? payload.errorMessage.trim()
      : null;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!entityType) {
    const err = new Error('entityType is required.');
    err.statusCode = 400;
    throw err;
  }
  if (entityType.length > 50) {
    const err = new Error('entityType must not exceed 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(localId) || localId <= 0) {
    const err = new Error('Valid localId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (zohoId && zohoId.length > 100) {
    const err = new Error('zohoId must not exceed 100 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_SYNC_STATUSES.includes(syncStatus)) {
    const err = new Error(`syncStatus must be one of: ${VALID_SYNC_STATUSES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  const [insertRes] = await pool.query(
    `INSERT INTO zoho_sync_logs
      (company_id, entity_type, local_id, zoho_id, sync_status, last_synced_at, error_message, is_active, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [companyId, entityType, localId, zohoId, syncStatus, lastSyncedAt, errorMessage, isActive]
  );

  return getZohoSyncLogById(insertRes.insertId);
}

/**
 * Updates an existing non-deleted Zoho sync log record.
 */
async function updateZohoSyncLog(id, payload = {}) {
  const existing = await getZohoSyncLogById(id);
  if (!existing) return null;

  const companyId =
    payload.companyId !== undefined ? Number(payload.companyId) : existing.companyId;
  const entityType =
    payload.entityType !== undefined ? String(payload.entityType).trim() : existing.entityType;
  const localId =
    payload.localId !== undefined ? Number(payload.localId) : existing.localId;
  const zohoId =
    payload.zohoId !== undefined
      ? payload.zohoId && String(payload.zohoId).trim()
        ? String(payload.zohoId).trim()
        : null
      : existing.zohoId || null;
  const syncStatus =
    payload.syncStatus !== undefined
      ? String(payload.syncStatus).trim().toUpperCase()
      : existing.syncStatus;
  let lastSyncedAt =
    payload.lastSyncedAt !== undefined
      ? toMySqlDateTime(payload.lastSyncedAt)
      : toMySqlDateTime(existing.lastSyncedAt);
  if (!lastSyncedAt && syncStatus === 'SYNCED') {
    lastSyncedAt = toMySqlDateTime(new Date());
  }
  const errorMessage =
    payload.errorMessage !== undefined
      ? payload.errorMessage && String(payload.errorMessage).trim()
        ? String(payload.errorMessage).trim()
        : null
      : existing.errorMessage || null;
  const isActive =
    payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.isActive ? 1 : 0;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!entityType) {
    const err = new Error('entityType is required.');
    err.statusCode = 400;
    throw err;
  }
  if (entityType.length > 50) {
    const err = new Error('entityType must not exceed 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(localId) || localId <= 0) {
    const err = new Error('Valid localId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (zohoId && zohoId.length > 100) {
    const err = new Error('zohoId must not exceed 100 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_SYNC_STATUSES.includes(syncStatus)) {
    const err = new Error(`syncStatus must be one of: ${VALID_SYNC_STATUSES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }

  await pool.query(
    `UPDATE zoho_sync_logs
     SET company_id = ?, entity_type = ?, local_id = ?, zoho_id = ?, sync_status = ?, last_synced_at = ?, error_message = ?, is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [
      companyId,
      entityType,
      localId,
      zohoId,
      syncStatus,
      lastSyncedAt,
      errorMessage,
      isActive,
      Number(id),
    ]
  );

  return getZohoSyncLogById(id);
}

/**
 * Soft deletes a Zoho sync log record.
 */
async function deleteZohoSyncLog(id) {
  const [result] = await pool.query(
    'UPDATE zoho_sync_logs SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_SYNC_STATUSES,
  getZohoSyncLogs,
  getZohoSyncLogById,
  createZohoSyncLog,
  updateZohoSyncLog,
  deleteZohoSyncLog,
};
