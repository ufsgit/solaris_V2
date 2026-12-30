const { pool } = require('../../../../db');

function toMySqlDate(value) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
}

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

function mapVehicleRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    regNumber: row.reg_number || '',
    model: row.model || '',
    insuranceExpiry: row.insurance_expiry ? toMySqlDate(row.insurance_expiry) : null,
    insuranceExpiryDisplay: formatDateDisplay(row.insurance_expiry),
    rcDocUrl: row.rc_doc_url || '',
    assignedTechId: row.assigned_tech_id !== null && row.assigned_tech_id !== undefined
      ? Number(row.assigned_tech_id)
      : null,
    assignedTechName: row.assigned_tech_name || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted vehicles with optional search, active filter, company/tech filters, and pagination.
 */
async function getVehicles({
  search = '',
  isActive = null,
  companyId = null,
  assignedTechId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['v.is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push(
      '(v.reg_number LIKE ? OR v.model LIKE ? OR c.company_name LIKE ? OR u.full_name LIKE ? OR u.username LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('v.is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('v.company_id = ?');
    params.push(Number(companyId));
  }

  if (assignedTechId !== null && assignedTechId !== undefined && assignedTechId !== '') {
    conditions.push('v.assigned_tech_id = ?');
    params.push(Number(assignedTechId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM vehicles v
     LEFT JOIN companies c ON c.company_id = v.company_id
     LEFT JOIN users u ON u.user_id = v.assigned_tech_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      v.id,
      v.company_id,
      c.company_name,
      v.reg_number,
      v.model,
      v.insurance_expiry,
      v.rc_doc_url,
      v.assigned_tech_id,
      COALESCE(NULLIF(TRIM(u.full_name), ''), u.username, '') AS assigned_tech_name,
      v.is_active,
      v.created_at,
      v.updated_at
     FROM vehicles v
     LEFT JOIN companies c ON c.company_id = v.company_id
     LEFT JOIN users u ON u.user_id = v.assigned_tech_id
     ${whereClause}
     ORDER BY v.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapVehicleRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted vehicle by ID.
 */
async function getVehicleById(id) {
  const [rows] = await pool.query(
    `SELECT
      v.id,
      v.company_id,
      c.company_name,
      v.reg_number,
      v.model,
      v.insurance_expiry,
      v.rc_doc_url,
      v.assigned_tech_id,
      COALESCE(NULLIF(TRIM(u.full_name), ''), u.username, '') AS assigned_tech_name,
      v.is_active,
      v.created_at,
      v.updated_at
     FROM vehicles v
     LEFT JOIN companies c ON c.company_id = v.company_id
     LEFT JOIN users u ON u.user_id = v.assigned_tech_id
     WHERE v.id = ? AND v.is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapVehicleRow(rows[0]) : null;
}

/**
 * Creates a new vehicle record or restores a soft-deleted match for (company_id, reg_number).
 */
async function createVehicle(payload = {}) {
  const companyId = Number(payload.companyId);
  const regNumber = typeof payload.regNumber === 'string' ? payload.regNumber.trim() : '';
  const model = typeof payload.model === 'string' ? payload.model.trim() : '';
  const insuranceExpiry = payload.insuranceExpiry ? toMySqlDate(payload.insuranceExpiry) : null;
  const rcDocUrl = typeof payload.rcDocUrl === 'string' && payload.rcDocUrl.trim()
    ? payload.rcDocUrl.trim()
    : null;
  const assignedTechId =
    payload.assignedTechId !== null &&
    payload.assignedTechId !== undefined &&
    payload.assignedTechId !== ''
      ? Number(payload.assignedTechId)
      : null;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!regNumber) {
    const err = new Error('regNumber is required.');
    err.statusCode = 400;
    throw err;
  }
  if (regNumber.length > 50) {
    const err = new Error('regNumber must not exceed 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!model) {
    const err = new Error('model is required.');
    err.statusCode = 400;
    throw err;
  }
  if (model.length > 150) {
    const err = new Error('model must not exceed 150 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (rcDocUrl && rcDocUrl.length > 500) {
    const err = new Error('rcDocUrl must not exceed 500 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (assignedTechId !== null && (!Number.isInteger(assignedTechId) || assignedTechId <= 0)) {
    const err = new Error('assignedTechId must be a valid user ID.');
    err.statusCode = 400;
    throw err;
  }

  const [existingRows] = await pool.query(
    'SELECT id, is_deleted FROM vehicles WHERE company_id = ? AND reg_number = ? LIMIT 1',
    [companyId, regNumber]
  );

  if (existingRows.length) {
    const existing = existingRows[0];
    if (existing.is_deleted === 0) {
      const err = new Error(`Vehicle with registration "${regNumber}" already exists for this company.`);
      err.statusCode = 409;
      throw err;
    }
    await pool.query(
      `UPDATE vehicles
       SET model = ?, insurance_expiry = ?, rc_doc_url = ?, assigned_tech_id = ?, is_active = ?, is_deleted = 0
       WHERE id = ?`,
      [model, insuranceExpiry, rcDocUrl, assignedTechId, isActive, existing.id]
    );
    return getVehicleById(existing.id);
  }

  const [insertRes] = await pool.query(
    `INSERT INTO vehicles (company_id, reg_number, model, insurance_expiry, rc_doc_url, assigned_tech_id, is_active, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
    [companyId, regNumber, model, insuranceExpiry, rcDocUrl, assignedTechId, isActive]
  );

  return getVehicleById(insertRes.insertId);
}

/**
 * Updates an existing non-deleted vehicle record.
 */
async function updateVehicle(id, payload = {}) {
  const existing = await getVehicleById(id);
  if (!existing) return null;

  const companyId =
    payload.companyId !== undefined ? Number(payload.companyId) : existing.companyId;
  const regNumber =
    payload.regNumber !== undefined ? String(payload.regNumber).trim() : existing.regNumber;
  const model =
    payload.model !== undefined ? String(payload.model).trim() : existing.model;
  const insuranceExpiry =
    payload.insuranceExpiry !== undefined
      ? toMySqlDate(payload.insuranceExpiry)
      : existing.insuranceExpiry;
  const rcDocUrl =
    payload.rcDocUrl !== undefined
      ? payload.rcDocUrl && String(payload.rcDocUrl).trim()
        ? String(payload.rcDocUrl).trim()
        : null
      : existing.rcDocUrl || null;
  const assignedTechId =
    payload.assignedTechId !== undefined
      ? payload.assignedTechId !== null && payload.assignedTechId !== ''
        ? Number(payload.assignedTechId)
        : null
      : existing.assignedTechId;
  const isActive =
    payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.isActive ? 1 : 0;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!regNumber) {
    const err = new Error('regNumber is required.');
    err.statusCode = 400;
    throw err;
  }
  if (regNumber.length > 50) {
    const err = new Error('regNumber must not exceed 50 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!model) {
    const err = new Error('model is required.');
    err.statusCode = 400;
    throw err;
  }
  if (model.length > 150) {
    const err = new Error('model must not exceed 150 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (rcDocUrl && rcDocUrl.length > 500) {
    const err = new Error('rcDocUrl must not exceed 500 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (assignedTechId !== null && (!Number.isInteger(assignedTechId) || assignedTechId <= 0)) {
    const err = new Error('assignedTechId must be a valid user ID.');
    err.statusCode = 400;
    throw err;
  }

  const [dupRows] = await pool.query(
    'SELECT id FROM vehicles WHERE company_id = ? AND reg_number = ? AND id <> ? AND is_deleted = 0 LIMIT 1',
    [companyId, regNumber, Number(id)]
  );
  if (dupRows.length) {
    const err = new Error(`Vehicle with registration "${regNumber}" already exists for this company.`);
    err.statusCode = 409;
    throw err;
  }

  await pool.query(
    `UPDATE vehicles
     SET company_id = ?, reg_number = ?, model = ?, insurance_expiry = ?, rc_doc_url = ?, assigned_tech_id = ?, is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [companyId, regNumber, model, insuranceExpiry, rcDocUrl, assignedTechId, isActive, Number(id)]
  );

  return getVehicleById(id);
}

/**
 * Soft deletes a vehicle record.
 */
async function deleteVehicle(id) {
  const [result] = await pool.query(
    'UPDATE vehicles SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
