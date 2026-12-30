const { pool } = require('../../../../db');

const VALID_STATUSES = ['DRAFT', 'PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

function mapProductionOrderRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    warehouseId: Number(row.warehouse_id),
    warehouseName: row.warehouse_name || '',
    bomId: Number(row.bom_id),
    bomName: row.bom_name || '',
    orderNo: row.order_no,
    qtyPlanned: Number(row.qty_planned ?? 0).toFixed(3),
    qtyProduced: Number(row.qty_produced ?? 0).toFixed(3),
    productionCost: Number(row.production_cost ?? 0).toFixed(2),
    status: row.status || 'DRAFT',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted production orders with optional search, status filter, foreign-key filters, and pagination.
 */
async function getProductionOrders({
  search = '',
  status = '',
  isActive = null,
  companyId = null,
  warehouseId = null,
  bomId = null,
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
    conditions.push(
      '(order_no LIKE ? OR status LIKE ? OR company_name LIKE ? OR warehouse_name LIKE ? OR bom_name LIKE ?)'
    );
    params.push(term, term, term, term, term);
  }

  if (status && String(status).trim() && String(status).trim().toUpperCase() !== 'ALL') {
    conditions.push('status = ?');
    params.push(String(status).trim().toUpperCase());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (warehouseId !== null && warehouseId !== undefined && warehouseId !== '') {
    conditions.push('warehouse_id = ?');
    params.push(Number(warehouseId));
  }

  if (bomId !== null && bomId !== undefined && bomId !== '') {
    conditions.push('bom_id = ?');
    params.push(Number(bomId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM production_orders ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      warehouse_id,
      warehouse_name,
      bom_id,
      bom_name,
      order_no,
      qty_planned,
      qty_produced,
      production_cost,
      status,
      is_active,
      created_at,
      updated_at
     FROM production_orders
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapProductionOrderRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted production order by ID.
 */
async function getProductionOrderById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      warehouse_id,
      warehouse_name,
      bom_id,
      bom_name,
      order_no,
      qty_planned,
      qty_produced,
      production_cost,
      status,
      is_active,
      created_at,
      updated_at
     FROM production_orders
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapProductionOrderRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    payload.companyName !== undefined && payload.companyName !== null
      ? String(payload.companyName).trim().slice(0, 150) || null
      : null;
  const warehouseId = Number(payload.warehouseId);
  const warehouseName =
    payload.warehouseName !== undefined && payload.warehouseName !== null
      ? String(payload.warehouseName).trim().slice(0, 255) || null
      : null;
  const bomId = Number(payload.bomId);
  const bomName =
    payload.bomName !== undefined && payload.bomName !== null
      ? String(payload.bomName).trim().slice(0, 255) || null
      : null;
  const orderNo = String(payload.orderNo || '').trim();
  const qtyPlanned =
    payload.qtyPlanned !== undefined && payload.qtyPlanned !== null && payload.qtyPlanned !== ''
      ? Number(payload.qtyPlanned)
      : 0;
  const qtyProduced =
    payload.qtyProduced !== undefined && payload.qtyProduced !== null && payload.qtyProduced !== ''
      ? Number(payload.qtyProduced)
      : 0;
  const productionCost =
    payload.productionCost !== undefined &&
    payload.productionCost !== null &&
    payload.productionCost !== ''
      ? Number(payload.productionCost)
      : 0;
  const status = String(payload.status || 'DRAFT').trim().toUpperCase();
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(warehouseId) || warehouseId <= 0) {
    const err = new Error('Valid warehouseId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(bomId) || bomId <= 0) {
    const err = new Error('Valid bomId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!orderNo || orderNo.length > 50) {
    const err = new Error('Order number is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(qtyPlanned) || qtyPlanned < 0) {
    const err = new Error('qtyPlanned must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(qtyProduced) || qtyProduced < 0) {
    const err = new Error('qtyProduced must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(productionCost) || productionCost < 0) {
    const err = new Error('productionCost must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!status || status.length > 30) {
    const err = new Error('Status is invalid (max 30 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    warehouseId,
    warehouseName,
    bomId,
    bomName,
    orderNo,
    qtyPlanned: Number(qtyPlanned.toFixed(3)),
    qtyProduced: Number(qtyProduced.toFixed(3)),
    productionCost: Number(productionCost.toFixed(2)),
    status,
    isActive,
  };
}

async function resolveOrderNames(data) {
  let companyName = data.companyName || null;
  let warehouseName = data.warehouseName || null;
  let bomName = data.bomName || null;

  if (!companyName) {
    const [cRows] = await pool.query(
      'SELECT company_name FROM companies WHERE company_id = ? LIMIT 1',
      [data.companyId]
    );
    companyName = cRows[0]?.company_name
      ? String(cRows[0].company_name).trim().slice(0, 150)
      : null;
  }
  if (!warehouseName) {
    const [wRows] = await pool.query('SELECT name FROM warehouses WHERE id = ? LIMIT 1', [
      data.warehouseId,
    ]);
    warehouseName = wRows[0]?.name ? String(wRows[0].name).trim().slice(0, 255) : null;
  }
  if (!bomName) {
    const [bRows] = await pool.query('SELECT bom_name FROM bom_headers WHERE id = ? LIMIT 1', [
      data.bomId,
    ]);
    bomName = bRows[0]?.bom_name ? String(bRows[0].bom_name).trim().slice(0, 255) : null;
  }
  return { companyName, warehouseName, bomName };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Order number already exists for this company.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId, warehouseId, or bomId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new production order (or restores a soft-deleted row with same company_id + order_no).
 */
async function createProductionOrder(payload = {}) {
  const data = normalizeAndValidatePayload(payload);
  const { companyName, warehouseName, bomName } = await resolveOrderNames(data);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM production_orders WHERE company_id = ? AND order_no = ? LIMIT 1',
    [data.companyId, data.orderNo]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE production_orders
           SET
            company_name = ?,
            warehouse_id = ?,
            warehouse_name = ?,
            bom_id = ?,
            bom_name = ?,
            qty_planned = ?,
            qty_produced = ?,
            production_cost = ?,
            status = ?,
            is_active = ?,
            is_deleted = 0
           WHERE id = ?`,
          [
            companyName,
            data.warehouseId,
            warehouseName,
            data.bomId,
            bomName,
            data.qtyPlanned,
            data.qtyProduced,
            data.productionCost,
            data.status,
            data.isActive,
            existing[0].id,
          ]
        );
        return getProductionOrderById(existing[0].id);
      }
      const err = new Error('Order number already exists for this company.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO production_orders (
        company_id,
        company_name,
        warehouse_id,
        warehouse_name,
        bom_id,
        bom_name,
        order_no,
        qty_planned,
        qty_produced,
        production_cost,
        status,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        companyName,
        data.warehouseId,
        warehouseName,
        data.bomId,
        bomName,
        data.orderNo,
        data.qtyPlanned,
        data.qtyProduced,
        data.productionCost,
        data.status,
        data.isActive,
      ]
    );
    return getProductionOrderById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted production order.
 */
async function updateProductionOrder(id, payload = {}) {
  const existing = await getProductionOrderById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);
  const { companyName, warehouseName, bomName } = await resolveOrderNames(data);

  const [dups] = await pool.query(
    'SELECT id FROM production_orders WHERE company_id = ? AND order_no = ? AND id <> ? LIMIT 1',
    [data.companyId, data.orderNo, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Order number already exists for this company.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE production_orders
       SET
        company_id = ?,
        company_name = ?,
        warehouse_id = ?,
        warehouse_name = ?,
        bom_id = ?,
        bom_name = ?,
        order_no = ?,
        qty_planned = ?,
        qty_produced = ?,
        production_cost = ?,
        status = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        companyName,
        data.warehouseId,
        warehouseName,
        data.bomId,
        bomName,
        data.orderNo,
        data.qtyPlanned,
        data.qtyProduced,
        data.productionCost,
        data.status,
        data.isActive,
        Number(id),
      ]
    );
    return getProductionOrderById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a production order by ID.
 */
async function deleteProductionOrder(id) {
  const [result] = await pool.query(
    'UPDATE production_orders SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_STATUSES,
  getProductionOrders,
  getProductionOrderById,
  createProductionOrder,
  updateProductionOrder,
  deleteProductionOrder,
};
