const { pool } = require('../../../../db');

function mapWarehouseStockRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    warehouseId: Number(row.warehouse_id),
    warehouseName: row.warehouse_name || '',
    itemId: Number(row.item_id),
    itemName: row.item_name || '',
    qtyOnHand: Number(row.qty_on_hand ?? 0).toFixed(3),
    qtyReserved: Number(row.qty_reserved ?? 0).toFixed(3),
    reorderLevel: Number(row.reorder_level ?? 0).toFixed(3),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted warehouse stock rows with optional filters and pagination.
 */
async function getWarehouseStocks({
  warehouseId = null,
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

  if (warehouseId !== null && warehouseId !== undefined && warehouseId !== '') {
    conditions.push('warehouse_id = ?');
    params.push(Number(warehouseId));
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
    `SELECT COUNT(*) AS total FROM warehouse_stock ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      warehouse_id,
      warehouse_name,
      item_id,
      item_name,
      qty_on_hand,
      qty_reserved,
      reorder_level,
      is_active,
      created_at,
      updated_at
     FROM warehouse_stock
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapWarehouseStockRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted warehouse stock row by ID.
 */
async function getWarehouseStockById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      warehouse_id,
      warehouse_name,
      item_id,
      item_name,
      qty_on_hand,
      qty_reserved,
      reorder_level,
      is_active,
      created_at,
      updated_at
     FROM warehouse_stock
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapWarehouseStockRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const warehouseId = Number(payload.warehouseId);
  const warehouseName =
    typeof payload.warehouseName === 'string' && payload.warehouseName.trim()
      ? payload.warehouseName.trim()
      : null;
  const itemId = Number(payload.itemId);
  const itemName =
    typeof payload.itemName === 'string' && payload.itemName.trim()
      ? payload.itemName.trim()
      : null;
  const qtyOnHand =
    payload.qtyOnHand !== undefined && payload.qtyOnHand !== null && payload.qtyOnHand !== ''
      ? Number(payload.qtyOnHand)
      : 0;
  const qtyReserved =
    payload.qtyReserved !== undefined && payload.qtyReserved !== null && payload.qtyReserved !== ''
      ? Number(payload.qtyReserved)
      : 0;
  const reorderLevel =
    payload.reorderLevel !== undefined &&
    payload.reorderLevel !== null &&
    payload.reorderLevel !== ''
      ? Number(payload.reorderLevel)
      : 0;
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(warehouseId) || warehouseId <= 0) {
    const err = new Error('Valid warehouseId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(itemId) || itemId <= 0) {
    const err = new Error('Valid itemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(qtyOnHand) || qtyOnHand < 0) {
    const err = new Error('qtyOnHand must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(qtyReserved) || qtyReserved < 0) {
    const err = new Error('qtyReserved must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(reorderLevel) || reorderLevel < 0) {
    const err = new Error('reorderLevel must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }

  return {
    warehouseId,
    warehouseName,
    itemId,
    itemName,
    qtyOnHand: Number(qtyOnHand.toFixed(3)),
    qtyReserved: Number(qtyReserved.toFixed(3)),
    reorderLevel: Number(reorderLevel.toFixed(3)),
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Stock record already exists for this warehouse and item.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid warehouseId or itemId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new warehouse stock record (or restores a soft-deleted row with same warehouse_id + item_id).
 */
async function createWarehouseStock(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM warehouse_stock WHERE warehouse_id = ? AND item_id = ? LIMIT 1',
    [data.warehouseId, data.itemId]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE warehouse_stock
           SET warehouse_name = ?, item_name = ?, qty_on_hand = ?, qty_reserved = ?, reorder_level = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [
            data.warehouseName,
            data.itemName,
            data.qtyOnHand,
            data.qtyReserved,
            data.reorderLevel,
            data.isActive,
            existing[0].id,
          ]
        );
        return getWarehouseStockById(existing[0].id);
      }
      const err = new Error('Stock record already exists for this warehouse and item.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO warehouse_stock (
        warehouse_id,
        warehouse_name,
        item_id,
        item_name,
        qty_on_hand,
        qty_reserved,
        reorder_level,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.warehouseId,
        data.warehouseName,
        data.itemId,
        data.itemName,
        data.qtyOnHand,
        data.qtyReserved,
        data.reorderLevel,
        data.isActive,
      ]
    );
    return getWarehouseStockById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted warehouse stock record.
 */
async function updateWarehouseStock(id, payload = {}) {
  const existing = await getWarehouseStockById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM warehouse_stock WHERE warehouse_id = ? AND item_id = ? AND id <> ? LIMIT 1',
    [data.warehouseId, data.itemId, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Stock record already exists for this warehouse and item.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE warehouse_stock
       SET
        warehouse_id = ?,
        warehouse_name = ?,
        item_id = ?,
        item_name = ?,
        qty_on_hand = ?,
        qty_reserved = ?,
        reorder_level = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.warehouseId,
        data.warehouseName,
        data.itemId,
        data.itemName,
        data.qtyOnHand,
        data.qtyReserved,
        data.reorderLevel,
        data.isActive,
        Number(id),
      ]
    );
    return getWarehouseStockById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a warehouse stock record by ID.
 */
async function deleteWarehouseStock(id) {
  const [result] = await pool.query(
    'UPDATE warehouse_stock SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getWarehouseStocks,
  getWarehouseStockById,
  createWarehouseStock,
  updateWarehouseStock,
  deleteWarehouseStock,
};
