const { pool } = require('../../../../db');

function mapBomItemRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    bomId: Number(row.bom_id),
    bomName: row.bom_name || '',
    rawItemId: Number(row.raw_item_id),
    rawItemName: row.raw_item_name || '',
    qtyRequired: Number(row.qty_required ?? 0).toFixed(3),
    unit: row.unit || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted BOM items with optional search, status filter, BOM/item filters, and pagination.
 */
async function getBomItems({
  search = '',
  isActive = null,
  bomId = null,
  rawItemId = null,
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
    conditions.push('(unit LIKE ? OR bom_name LIKE ? OR raw_item_name LIKE ?)');
    params.push(term, term, term);
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (bomId !== null && bomId !== undefined && bomId !== '') {
    conditions.push('bom_id = ?');
    params.push(Number(bomId));
  }

  if (rawItemId !== null && rawItemId !== undefined && rawItemId !== '') {
    conditions.push('raw_item_id = ?');
    params.push(Number(rawItemId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM bom_items ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      bom_id,
      bom_name,
      raw_item_id,
      raw_item_name,
      qty_required,
      unit,
      is_active,
      created_at,
      updated_at
     FROM bom_items
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapBomItemRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted BOM item by ID.
 */
async function getBomItemById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      bom_id,
      bom_name,
      raw_item_id,
      raw_item_name,
      qty_required,
      unit,
      is_active,
      created_at,
      updated_at
     FROM bom_items
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapBomItemRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const bomId = Number(payload.bomId);
  const bomName =
    payload.bomName !== undefined && payload.bomName !== null
      ? String(payload.bomName).trim().slice(0, 255) || null
      : null;
  const rawItemId = Number(payload.rawItemId);
  const rawItemName =
    payload.rawItemName !== undefined && payload.rawItemName !== null
      ? String(payload.rawItemName).trim().slice(0, 255) || null
      : null;
  const qtyRequired =
    payload.qtyRequired !== undefined && payload.qtyRequired !== null && payload.qtyRequired !== ''
      ? Number(payload.qtyRequired)
      : 0;
  const unit = String(payload.unit || '').trim();
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(bomId) || bomId <= 0) {
    const err = new Error('Valid bomId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(rawItemId) || rawItemId <= 0) {
    const err = new Error('Valid rawItemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(qtyRequired) || qtyRequired < 0) {
    const err = new Error('qtyRequired must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!unit || unit.length > 50) {
    const err = new Error('Unit is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    bomId,
    bomName,
    rawItemId,
    rawItemName,
    qtyRequired: Number(qtyRequired.toFixed(3)),
    unit,
    isActive,
  };
}

async function resolveBomAndItemNames(bomId, providedBomName, rawItemId, providedRawItemName) {
  let bomName = providedBomName || null;
  let rawItemName = providedRawItemName || null;
  if (!bomName) {
    const [bRows] = await pool.query('SELECT bom_name FROM bom_headers WHERE id = ? LIMIT 1', [
      Number(bomId),
    ]);
    bomName = bRows[0]?.bom_name ? String(bRows[0].bom_name).trim().slice(0, 255) : null;
  }
  if (!rawItemName) {
    const [iRows] = await pool.query('SELECT name FROM items WHERE id = ? LIMIT 1', [
      Number(rawItemId),
    ]);
    rawItemName = iRows[0]?.name ? String(iRows[0].name).trim().slice(0, 255) : null;
  }
  return { bomName, rawItemName };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Raw item already exists in this BOM.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid bomId or rawItemId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new BOM item (or restores a soft-deleted row with same bom_id + raw_item_id).
 */
async function createBomItem(payload = {}) {
  const data = normalizeAndValidatePayload(payload);
  const { bomName, rawItemName } = await resolveBomAndItemNames(
    data.bomId,
    data.bomName,
    data.rawItemId,
    data.rawItemName
  );

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM bom_items WHERE bom_id = ? AND raw_item_id = ? LIMIT 1',
    [data.bomId, data.rawItemId]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE bom_items
           SET bom_name = ?, raw_item_name = ?, qty_required = ?, unit = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [bomName, rawItemName, data.qtyRequired, data.unit, data.isActive, existing[0].id]
        );
        return getBomItemById(existing[0].id);
      }
      const err = new Error('Raw item already exists in this BOM.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO bom_items (
        bom_id,
        bom_name,
        raw_item_id,
        raw_item_name,
        qty_required,
        unit,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.bomId,
        bomName,
        data.rawItemId,
        rawItemName,
        data.qtyRequired,
        data.unit,
        data.isActive,
      ]
    );
    return getBomItemById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted BOM item.
 */
async function updateBomItem(id, payload = {}) {
  const existing = await getBomItemById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);
  const { bomName, rawItemName } = await resolveBomAndItemNames(
    data.bomId,
    data.bomName,
    data.rawItemId,
    data.rawItemName
  );

  const [dups] = await pool.query(
    'SELECT id FROM bom_items WHERE bom_id = ? AND raw_item_id = ? AND id <> ? LIMIT 1',
    [data.bomId, data.rawItemId, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Raw item already exists in this BOM.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE bom_items
       SET
        bom_id = ?,
        bom_name = ?,
        raw_item_id = ?,
        raw_item_name = ?,
        qty_required = ?,
        unit = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.bomId,
        bomName,
        data.rawItemId,
        rawItemName,
        data.qtyRequired,
        data.unit,
        data.isActive,
        Number(id),
      ]
    );
    return getBomItemById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a BOM item by ID.
 */
async function deleteBomItem(id) {
  const [result] = await pool.query(
    'UPDATE bom_items SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getBomItems,
  getBomItemById,
  createBomItem,
  updateBomItem,
  deleteBomItem,
};
