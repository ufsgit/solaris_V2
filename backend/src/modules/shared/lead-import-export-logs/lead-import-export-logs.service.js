const { pool } = require('../../../../db');

const VALID_TYPES = ['import', 'export'];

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

function mapLogRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    type: row.type,
    fileUrl: row.file_url || '',
    totalRows: Number(row.total_rows ?? 0),
    duplicateCount: Number(row.duplicate_count ?? 0),
    status: row.status || '',
    createdBy: Number(row.created_by),
    createdAt: row.created_at,
    createdDate: formatDateDisplay(row.created_at),
    isActive: Boolean(row.is_active),
  };
}

/**
 * Lists non-deleted lead import/export logs with optional filters and pagination.
 */
async function getLeadImportExportLogs({
  search = '',
  type = '',
  isActive = null,
  companyId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_delete = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(file_url LIKE ? OR status LIKE ? OR type LIKE ?)');
    params.push(term, term, term);
  }

  if (type && VALID_TYPES.includes(String(type).trim().toLowerCase())) {
    conditions.push('type = ?');
    params.push(String(type).trim().toLowerCase());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM lead_import_export_logs ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      type,
      file_url,
      total_rows,
      duplicate_count,
      status,
      created_by,
      created_at,
      is_active
     FROM lead_import_export_logs
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapLogRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted log by ID.
 */
async function getLeadImportExportLogById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      type,
      file_url,
      total_rows,
      duplicate_count,
      status,
      created_by,
      created_at,
      is_active
     FROM lead_import_export_logs
     WHERE id = ? AND is_delete = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapLogRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}, user = null) {
  const companyId = Number(payload.companyId);
  const type = String(payload.type || '').trim().toLowerCase();
  const fileUrl =
    payload.fileUrl !== undefined && payload.fileUrl !== null
      ? String(payload.fileUrl).trim()
      : '';
  const totalRows =
    payload.totalRows !== undefined && payload.totalRows !== null && payload.totalRows !== ''
      ? Number(payload.totalRows)
      : 0;
  const duplicateCount =
    payload.duplicateCount !== undefined &&
    payload.duplicateCount !== null &&
    payload.duplicateCount !== ''
      ? Number(payload.duplicateCount)
      : 0;
  const status =
    payload.status !== undefined && payload.status !== null
      ? String(payload.status).trim()
      : '';
  const rawCreatedBy = payload.createdBy ?? user?.userId ?? user?.id;
  const createdBy = Number(rawCreatedBy);
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_TYPES.includes(type)) {
    const err = new Error('type must be either "import" or "export".');
    err.statusCode = 400;
    throw err;
  }
  if (fileUrl.length > 500) {
    const err = new Error('fileUrl must be at most 500 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(totalRows) || totalRows < 0) {
    const err = new Error('totalRows must be a non-negative integer.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(duplicateCount) || duplicateCount < 0) {
    const err = new Error('duplicateCount must be a non-negative integer.');
    err.statusCode = 400;
    throw err;
  }
  if (status.length > 50) {
    const err = new Error('status must be at most 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(createdBy) || createdBy <= 0) {
    const err = new Error('Valid createdBy user ID is required.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    type,
    fileUrl: fileUrl || null,
    totalRows,
    duplicateCount,
    status: status || null,
    createdBy,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId or createdBy user ID (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new lead import/export log.
 */
async function createLeadImportExportLog(payload = {}, user = null) {
  const data = normalizeAndValidatePayload(payload, user);

  try {
    const [result] = await pool.query(
      `INSERT INTO lead_import_export_logs (
        company_id,
        type,
        file_url,
        total_rows,
        duplicate_count,
        status,
        created_by,
        is_active,
        is_delete
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.type,
        data.fileUrl,
        data.totalRows,
        data.duplicateCount,
        data.status,
        data.createdBy,
        data.isActive,
      ]
    );
    return getLeadImportExportLogById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted lead import/export log.
 */
async function updateLeadImportExportLog(id, payload = {}, user = null) {
  const existing = await getLeadImportExportLogById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(
    { ...payload, createdBy: payload.createdBy ?? existing.createdBy },
    user
  );

  try {
    await pool.query(
      `UPDATE lead_import_export_logs
       SET
        company_id = ?,
        type = ?,
        file_url = ?,
        total_rows = ?,
        duplicate_count = ?,
        status = ?,
        created_by = ?,
        is_active = ?
       WHERE id = ? AND is_delete = 0`,
      [
        data.companyId,
        data.type,
        data.fileUrl,
        data.totalRows,
        data.duplicateCount,
        data.status,
        data.createdBy,
        data.isActive,
        Number(id),
      ]
    );
    return getLeadImportExportLogById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a lead import/export log by ID.
 */
async function deleteLeadImportExportLog(id) {
  const [result] = await pool.query(
    'UPDATE lead_import_export_logs SET is_delete = 1 WHERE id = ? AND is_delete = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_TYPES,
  getLeadImportExportLogs,
  getLeadImportExportLogById,
  createLeadImportExportLog,
  updateLeadImportExportLog,
  deleteLeadImportExportLog,
};
