const { pool } = require('../../../../db');

function mapWarehouseRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    name: row.name,
    code: row.code,
    address: row.address || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted warehouses with optional search, status filter, company filter, and pagination.
 */
async function getWarehouses({
  search = '',
  isActive = null,
  companyId = null,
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
    conditions.push('(name LIKE ? OR code LIKE ? OR address LIKE ? OR company_name LIKE ?)');
    params.push(term, term, term, term);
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
    `SELECT COUNT(*) AS total FROM warehouses ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      name,
      code,
      address,
      is_active,
      created_at,
      updated_at
     FROM warehouses
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapWarehouseRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted warehouse by ID.
 */
async function getWarehouseById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      name,
      code,
      address,
      is_active,
      created_at,
      updated_at
     FROM warehouses
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapWarehouseRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const name = String(payload.name || '').trim();
  const code = String(payload.code || '').trim();
  const address =
    payload.address !== undefined && payload.address !== null
      ? String(payload.address).trim()
      : '';
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!name || name.length > 255) {
    const err = new Error('Warehouse name is required (max 255 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!code || code.length > 50) {
    const err = new Error('Warehouse code is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    name,
    code,
    address: address || null,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Warehouse code already exists for this company.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId (referenced company not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new warehouse (or restores a soft-deleted row with the same company_id + code).
 */
async function createWarehouse(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM warehouses WHERE company_id = ? AND code = ? LIMIT 1',
    [data.companyId, data.code]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE warehouses
           SET company_name = ?, name = ?, address = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [data.companyName, data.name, data.address, data.isActive, existing[0].id]
        );
        return getWarehouseById(existing[0].id);
      }
      const err = new Error('Warehouse code already exists for this company.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO warehouses (
        company_id,
        company_name,
        name,
        code,
        address,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [data.companyId, data.companyName, data.name, data.code, data.address, data.isActive]
    );
    return getWarehouseById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted warehouse.
 */
async function updateWarehouse(id, payload = {}) {
  const existing = await getWarehouseById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM warehouses WHERE company_id = ? AND code = ? AND id <> ? LIMIT 1',
    [data.companyId, data.code, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Warehouse code already exists for this company.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE warehouses
       SET
        company_id = ?,
        company_name = ?,
        name = ?,
        code = ?,
        address = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [data.companyId, data.companyName, data.name, data.code, data.address, data.isActive, Number(id)]
    );
    return getWarehouseById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a warehouse by ID.
 */
async function deleteWarehouse(id) {
  const [result] = await pool.query(
    'UPDATE warehouses SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getWarehouses,
  getWarehouseById,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
};
