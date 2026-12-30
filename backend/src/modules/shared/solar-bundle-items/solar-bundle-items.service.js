const { pool } = require('../../../../db');

function mapBundleItemRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    bundleId: Number(row.bundle_id),
    bundleName: row.bundle_name || '',
    itemId: Number(row.item_id),
    itemName: row.item_name || '',
    qty: Number(row.qty ?? 0).toFixed(3),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted solar bundle items with optional filters and pagination.
 */
async function getSolarBundleItems({
  bundleId = null,
  itemId = null,
  isActive = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (bundleId !== null && bundleId !== undefined && bundleId !== '') {
    conditions.push('bundle_id = ?');
    params.push(Number(bundleId));
  }

  if (itemId !== null && itemId !== undefined && itemId !== '') {
    conditions.push('item_id = ?');
    params.push(Number(itemId));
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM solar_bundle_items ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      bundle_id,
      bundle_name,
      item_id,
      item_name,
      qty,
      is_active,
      created_at,
      updated_at
     FROM solar_bundle_items
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapBundleItemRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted solar bundle item by ID.
 */
async function getSolarBundleItemById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      bundle_id,
      bundle_name,
      item_id,
      item_name,
      qty,
      is_active,
      created_at,
      updated_at
     FROM solar_bundle_items
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapBundleItemRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const bundleId = Number(payload.bundleId);
  const bundleName =
    typeof payload.bundleName === 'string' && payload.bundleName.trim()
      ? payload.bundleName.trim()
      : null;
  const itemId = Number(payload.itemId);
  const itemName =
    typeof payload.itemName === 'string' && payload.itemName.trim()
      ? payload.itemName.trim()
      : null;
  const qty =
    payload.qty !== undefined && payload.qty !== null && payload.qty !== ''
      ? Number(payload.qty)
      : 0;
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(bundleId) || bundleId <= 0) {
    const err = new Error('Valid bundleId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(itemId) || itemId <= 0) {
    const err = new Error('Valid itemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(qty) || qty < 0) {
    const err = new Error('qty must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }

  return {
    bundleId,
    bundleName,
    itemId,
    itemName,
    qty: Number(qty.toFixed(3)),
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Item already exists in this solar plant bundle.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid bundleId or itemId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new solar bundle item (or restores a soft-deleted row with same bundle_id + item_id).
 */
async function createSolarBundleItem(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM solar_bundle_items WHERE bundle_id = ? AND item_id = ? LIMIT 1',
    [data.bundleId, data.itemId]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE solar_bundle_items
           SET bundle_name = ?, item_name = ?, qty = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [data.bundleName, data.itemName, data.qty, data.isActive, existing[0].id]
        );
        return getSolarBundleItemById(existing[0].id);
      }
      const err = new Error('Item already exists in this solar plant bundle.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO solar_bundle_items (
        bundle_id,
        bundle_name,
        item_id,
        item_name,
        qty,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [data.bundleId, data.bundleName, data.itemId, data.itemName, data.qty, data.isActive]
    );
    return getSolarBundleItemById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted solar bundle item.
 */
async function updateSolarBundleItem(id, payload = {}) {
  const existing = await getSolarBundleItemById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM solar_bundle_items WHERE bundle_id = ? AND item_id = ? AND id <> ? LIMIT 1',
    [data.bundleId, data.itemId, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Item already exists in this solar plant bundle.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE solar_bundle_items
       SET
        bundle_id = ?,
        bundle_name = ?,
        item_id = ?,
        item_name = ?,
        qty = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [data.bundleId, data.bundleName, data.itemId, data.itemName, data.qty, data.isActive, Number(id)]
    );
    return getSolarBundleItemById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a solar bundle item by ID.
 */
async function deleteSolarBundleItem(id) {
  const [result] = await pool.query(
    'UPDATE solar_bundle_items SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getSolarBundleItems,
  getSolarBundleItemById,
  createSolarBundleItem,
  updateSolarBundleItem,
  deleteSolarBundleItem,
};
