const { pool } = require('../../../../db');

function mapBomHeaderRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    finishedItemId: Number(row.finished_item_id),
    finishedItemName: row.finished_item_name || '',
    bomName: row.bom_name,
    version: row.version || '1.0',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted BOM headers with optional search, status filter, company/item filters, and pagination.
 */
async function getBomHeaders({
  search = '',
  isActive = null,
  companyId = null,
  finishedItemId = null,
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
    conditions.push('(bom_name LIKE ? OR version LIKE ? OR finished_item_name LIKE ?)');
    params.push(term, term, term);
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (finishedItemId !== null && finishedItemId !== undefined && finishedItemId !== '') {
    conditions.push('finished_item_id = ?');
    params.push(Number(finishedItemId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM bom_headers ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      finished_item_id,
      finished_item_name,
      bom_name,
      version,
      is_active,
      created_at,
      updated_at
     FROM bom_headers
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapBomHeaderRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted BOM header by ID.
 */
async function getBomHeaderById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      finished_item_id,
      finished_item_name,
      bom_name,
      version,
      is_active,
      created_at,
      updated_at
     FROM bom_headers
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapBomHeaderRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const finishedItemId = Number(payload.finishedItemId);
  const finishedItemName =
    payload.finishedItemName !== undefined && payload.finishedItemName !== null
      ? String(payload.finishedItemName).trim().slice(0, 255) || null
      : null;
  const bomName = String(payload.bomName || '').trim();
  const version =
    payload.version !== undefined && payload.version !== null && String(payload.version).trim()
      ? String(payload.version).trim()
      : '1.0';
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(finishedItemId) || finishedItemId <= 0) {
    const err = new Error('Valid finishedItemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!bomName || bomName.length > 255) {
    const err = new Error('BOM name is required (max 255 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (version.length > 50) {
    const err = new Error('Version must be at most 50 characters.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    finishedItemId,
    finishedItemName,
    bomName,
    version,
    isActive,
  };
}

async function resolveFinishedItemName(finishedItemId, providedName) {
  if (providedName) return providedName;
  const [rows] = await pool.query('SELECT name FROM items WHERE id = ? LIMIT 1', [
    Number(finishedItemId),
  ]);
  return rows[0]?.name ? String(rows[0].name).trim().slice(0, 255) : null;
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('BOM already exists for this company, finished item, and version.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId or finishedItemId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new BOM header (or restores a soft-deleted row with same company_id + finished_item_id + version).
 */
async function createBomHeader(payload = {}) {
  const data = normalizeAndValidatePayload(payload);
  const finishedItemName = await resolveFinishedItemName(
    data.finishedItemId,
    data.finishedItemName
  );

  const [existing] = await pool.query(
    `SELECT id, is_deleted
     FROM bom_headers
     WHERE company_id = ? AND finished_item_id = ? AND version = ?
     LIMIT 1`,
    [data.companyId, data.finishedItemId, data.version]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE bom_headers
           SET finished_item_name = ?, bom_name = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [finishedItemName, data.bomName, data.isActive, existing[0].id]
        );
        return getBomHeaderById(existing[0].id);
      }
      const err = new Error('BOM already exists for this company, finished item, and version.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO bom_headers (
        company_id,
        finished_item_id,
        finished_item_name,
        bom_name,
        version,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.finishedItemId,
        finishedItemName,
        data.bomName,
        data.version,
        data.isActive,
      ]
    );
    return getBomHeaderById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted BOM header.
 */
async function updateBomHeader(id, payload = {}) {
  const existing = await getBomHeaderById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);
  const finishedItemName = await resolveFinishedItemName(
    data.finishedItemId,
    data.finishedItemName
  );

  const [dups] = await pool.query(
    `SELECT id
     FROM bom_headers
     WHERE company_id = ? AND finished_item_id = ? AND version = ? AND id <> ?
     LIMIT 1`,
    [data.companyId, data.finishedItemId, data.version, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('BOM already exists for this company, finished item, and version.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE bom_headers
       SET
        company_id = ?,
        finished_item_id = ?,
        finished_item_name = ?,
        bom_name = ?,
        version = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        data.finishedItemId,
        finishedItemName,
        data.bomName,
        data.version,
        data.isActive,
        Number(id),
      ]
    );
    return getBomHeaderById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a BOM header by ID.
 */
async function deleteBomHeader(id) {
  const [result] = await pool.query(
    'UPDATE bom_headers SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getBomHeaders,
  getBomHeaderById,
  createBomHeader,
  updateBomHeader,
  deleteBomHeader,
};
