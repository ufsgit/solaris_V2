const { pool } = require('../../../../db');

function mapCompanySettingRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    gstNumber: row.gst_number || '',
    stateCode: row.state_code || '',
    fyStartMonth:
      row.fy_start_month !== null && row.fy_start_month !== undefined
        ? Number(row.fy_start_month)
        : null,
    fyEndMonth:
      row.fy_end_month !== null && row.fy_end_month !== undefined
        ? Number(row.fy_end_month)
        : null,
    currency: row.currency || '',
    logoUrl: row.logo_url || '',
    isActive: Boolean(row.is_active),
  };
}

/**
 * Lists non-deleted company settings with optional search, status filter, and pagination.
 */
async function getCompanySettings({
  search = '',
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
    conditions.push('(gst_number LIKE ? OR state_code LIKE ? OR currency LIKE ?)');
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

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM company_setting ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      gst_number,
      state_code,
      fy_start_month,
      fy_end_month,
      currency,
      logo_url,
      is_active
     FROM company_setting
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapCompanySettingRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted company setting by ID.
 */
async function getCompanySettingById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      gst_number,
      state_code,
      fy_start_month,
      fy_end_month,
      currency,
      logo_url,
      is_active
     FROM company_setting
     WHERE id = ? AND is_delete = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapCompanySettingRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const gstNumber =
    payload.gstNumber !== undefined && payload.gstNumber !== null
      ? String(payload.gstNumber).trim()
      : '';
  const stateCode =
    payload.stateCode !== undefined && payload.stateCode !== null
      ? String(payload.stateCode).trim()
      : '';
  const fyStartMonth =
    payload.fyStartMonth !== undefined &&
    payload.fyStartMonth !== null &&
    payload.fyStartMonth !== ''
      ? Number(payload.fyStartMonth)
      : null;
  const fyEndMonth =
    payload.fyEndMonth !== undefined &&
    payload.fyEndMonth !== null &&
    payload.fyEndMonth !== ''
      ? Number(payload.fyEndMonth)
      : null;
  const currency =
    payload.currency !== undefined && payload.currency !== null
      ? String(payload.currency).trim()
      : '';
  const logoUrl =
    payload.logoUrl !== undefined && payload.logoUrl !== null
      ? String(payload.logoUrl).trim()
      : '';
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (gstNumber.length > 50) {
    const err = new Error('GST number must be at most 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (stateCode.length > 20) {
    const err = new Error('State code must be at most 20 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (fyStartMonth !== null && (!Number.isInteger(fyStartMonth) || fyStartMonth < 1 || fyStartMonth > 12)) {
    const err = new Error('fyStartMonth must be between 1 and 12.');
    err.statusCode = 400;
    throw err;
  }
  if (fyEndMonth !== null && (!Number.isInteger(fyEndMonth) || fyEndMonth < 1 || fyEndMonth > 12)) {
    const err = new Error('fyEndMonth must be between 1 and 12.');
    err.statusCode = 400;
    throw err;
  }
  if (currency.length > 10) {
    const err = new Error('Currency must be at most 10 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (logoUrl.length > 500) {
    const err = new Error('Logo URL must be at most 500 characters.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    gstNumber: gstNumber || null,
    stateCode: stateCode || null,
    fyStartMonth,
    fyEndMonth,
    currency: currency || null,
    logoUrl: logoUrl || null,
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
 * Creates a new company setting.
 */
async function createCompanySetting(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  try {
    const [result] = await pool.query(
      `INSERT INTO company_setting (
        company_id,
        gst_number,
        state_code,
        fy_start_month,
        fy_end_month,
        currency,
        logo_url,
        is_active,
        is_delete
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.gstNumber,
        data.stateCode,
        data.fyStartMonth,
        data.fyEndMonth,
        data.currency,
        data.logoUrl,
        data.isActive,
      ]
    );
    return getCompanySettingById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted company setting.
 */
async function updateCompanySetting(id, payload = {}) {
  const existing = await getCompanySettingById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  try {
    await pool.query(
      `UPDATE company_setting
       SET
        company_id = ?,
        gst_number = ?,
        state_code = ?,
        fy_start_month = ?,
        fy_end_month = ?,
        currency = ?,
        logo_url = ?,
        is_active = ?
       WHERE id = ? AND is_delete = 0`,
      [
        data.companyId,
        data.gstNumber,
        data.stateCode,
        data.fyStartMonth,
        data.fyEndMonth,
        data.currency,
        data.logoUrl,
        data.isActive,
        Number(id),
      ]
    );
    return getCompanySettingById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a company setting by ID.
 */
async function deleteCompanySetting(id) {
  const [result] = await pool.query(
    'UPDATE company_setting SET is_delete = 1 WHERE id = ? AND is_delete = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getCompanySettings,
  getCompanySettingById,
  createCompanySetting,
  updateCompanySetting,
  deleteCompanySetting,
};
