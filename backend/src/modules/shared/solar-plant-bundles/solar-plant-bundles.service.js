const { pool } = require('../../../../db');

function mapBundleRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    bundleName: row.bundle_name,
    capacityKw: Number(row.capacity_kw ?? 0).toFixed(2),
    totalCost: Number(row.total_cost ?? 0).toFixed(2),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted solar plant bundles with optional search, status filter, company filter, and pagination.
 */
async function getSolarPlantBundles({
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
    conditions.push('(bundle_name LIKE ? OR company_name LIKE ?)');
    params.push(term, term);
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
    `SELECT COUNT(*) AS total FROM solar_plant_bundles ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      bundle_name,
      capacity_kw,
      total_cost,
      is_active,
      created_at,
      updated_at
     FROM solar_plant_bundles
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapBundleRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted solar plant bundle by ID.
 */
async function getSolarPlantBundleById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      bundle_name,
      capacity_kw,
      total_cost,
      is_active,
      created_at,
      updated_at
     FROM solar_plant_bundles
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapBundleRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const bundleName = String(payload.bundleName || '').trim();
  const capacityKw = Number(payload.capacityKw);
  const totalCost =
    payload.totalCost !== undefined && payload.totalCost !== null && payload.totalCost !== ''
      ? Number(payload.totalCost)
      : 0;
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!bundleName || bundleName.length > 255) {
    const err = new Error('Bundle name is required (max 255 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(capacityKw) || capacityKw <= 0) {
    const err = new Error('capacityKw must be greater than 0.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(totalCost) || totalCost < 0) {
    const err = new Error('totalCost must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    bundleName,
    capacityKw: Number(capacityKw.toFixed(2)),
    totalCost: Number(totalCost.toFixed(2)),
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Bundle name already exists for this company.');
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
 * Creates a new solar plant bundle (or restores a soft-deleted row with same company_id + bundle_name).
 */
async function createSolarPlantBundle(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM solar_plant_bundles WHERE company_id = ? AND bundle_name = ? LIMIT 1',
    [data.companyId, data.bundleName]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE solar_plant_bundles
           SET company_name = ?, capacity_kw = ?, total_cost = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [data.companyName, data.capacityKw, data.totalCost, data.isActive, existing[0].id]
        );
        return getSolarPlantBundleById(existing[0].id);
      }
      const err = new Error('Bundle name already exists for this company.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO solar_plant_bundles (
        company_id,
        company_name,
        bundle_name,
        capacity_kw,
        total_cost,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [data.companyId, data.companyName, data.bundleName, data.capacityKw, data.totalCost, data.isActive]
    );
    return getSolarPlantBundleById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted solar plant bundle.
 */
async function updateSolarPlantBundle(id, payload = {}) {
  const existing = await getSolarPlantBundleById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM solar_plant_bundles WHERE company_id = ? AND bundle_name = ? AND id <> ? LIMIT 1',
    [data.companyId, data.bundleName, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Bundle name already exists for this company.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE solar_plant_bundles
       SET
        company_id = ?,
        company_name = ?,
        bundle_name = ?,
        capacity_kw = ?,
        total_cost = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [data.companyId, data.companyName, data.bundleName, data.capacityKw, data.totalCost, data.isActive, Number(id)]
    );
    return getSolarPlantBundleById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a solar plant bundle by ID.
 */
async function deleteSolarPlantBundle(id) {
  const [result] = await pool.query(
    'UPDATE solar_plant_bundles SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getSolarPlantBundles,
  getSolarPlantBundleById,
  createSolarPlantBundle,
  updateSolarPlantBundle,
  deleteSolarPlantBundle,
};
