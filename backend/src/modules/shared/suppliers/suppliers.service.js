const { pool } = require('../../../../db');

function mapSupplierRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    name: row.name,
    gstNo: row.gst_no || '',
    phone: row.phone || '',
    email: row.email || '',
    address: row.address || '',
    openingBalance: Number(row.opening_balance ?? 0).toFixed(2),
    currentBalance: Number(row.current_balance ?? 0).toFixed(2),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted suppliers with optional search, status filter, company filter, and pagination.
 */
async function getSuppliers({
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
    conditions.push('(name LIKE ? OR company_name LIKE ? OR gst_no LIKE ? OR phone LIKE ? OR email LIKE ?)');
    params.push(term, term, term, term, term);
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
    `SELECT COUNT(*) AS total FROM suppliers ${whereClause}`,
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
      gst_no,
      phone,
      email,
      address,
      opening_balance,
      current_balance,
      is_active,
      created_at,
      updated_at
     FROM suppliers
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapSupplierRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted supplier by ID.
 */
async function getSupplierById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      name,
      gst_no,
      phone,
      email,
      address,
      opening_balance,
      current_balance,
      is_active,
      created_at,
      updated_at
     FROM suppliers
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapSupplierRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const name = String(payload.name || '').trim();
  const gstNo =
    payload.gstNo !== undefined && payload.gstNo !== null ? String(payload.gstNo).trim() : '';
  const phone =
    payload.phone !== undefined && payload.phone !== null ? String(payload.phone).trim() : '';
  const email =
    payload.email !== undefined && payload.email !== null ? String(payload.email).trim() : '';
  const address =
    payload.address !== undefined && payload.address !== null
      ? String(payload.address).trim()
      : '';
  const openingBalance =
    payload.openingBalance !== undefined &&
    payload.openingBalance !== null &&
    payload.openingBalance !== ''
      ? Number(payload.openingBalance)
      : 0;
  const currentBalance =
    payload.currentBalance !== undefined &&
    payload.currentBalance !== null &&
    payload.currentBalance !== ''
      ? Number(payload.currentBalance)
      : 0;
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!name || name.length > 255) {
    const err = new Error('Supplier name is required (max 255 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (gstNo.length > 50) {
    const err = new Error('GST number must be at most 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (phone.length > 20) {
    const err = new Error('Phone must be at most 20 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (email.length > 255) {
    const err = new Error('Email must be at most 255 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(openingBalance)) {
    const err = new Error('openingBalance must be a valid number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(currentBalance)) {
    const err = new Error('currentBalance must be a valid number.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    name,
    gstNo: gstNo || null,
    phone: phone || null,
    email: email || null,
    address: address || null,
    openingBalance: Number(openingBalance.toFixed(2)),
    currentBalance: Number(currentBalance.toFixed(2)),
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId (referenced company not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new supplier.
 */
async function createSupplier(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  try {
    const [result] = await pool.query(
      `INSERT INTO suppliers (
        company_id,
        company_name,
        name,
        gst_no,
        phone,
        email,
        address,
        opening_balance,
        current_balance,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.companyName,
        data.name,
        data.gstNo,
        data.phone,
        data.email,
        data.address,
        data.openingBalance,
        data.currentBalance,
        data.isActive,
      ]
    );
    return getSupplierById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted supplier.
 */
async function updateSupplier(id, payload = {}) {
  const existing = await getSupplierById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  try {
    await pool.query(
      `UPDATE suppliers
       SET
        company_id = ?,
        company_name = ?,
        name = ?,
        gst_no = ?,
        phone = ?,
        email = ?,
        address = ?,
        opening_balance = ?,
        current_balance = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        data.companyName,
        data.name,
        data.gstNo,
        data.phone,
        data.email,
        data.address,
        data.openingBalance,
        data.currentBalance,
        data.isActive,
        Number(id),
      ]
    );
    return getSupplierById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a supplier by ID.
 */
async function deleteSupplier(id) {
  const [result] = await pool.query(
    'UPDATE suppliers SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};
