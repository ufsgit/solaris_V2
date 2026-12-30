const { pool } = require('../../../../db');

const VALID_STATUSES = ['DRAFT', 'PENDING', 'APPROVED', 'ORDERED', 'RECEIVED', 'CANCELLED'];

function formatDateIso(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

function mapPurchaseOrderRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    warehouseId: Number(row.warehouse_id),
    warehouseName: row.warehouse_name || '',
    supplierId: Number(row.supplier_id),
    supplierName: row.supplier_name || '',
    poNumber: row.po_number,
    orderDate: formatDateIso(row.order_date),
    orderDateDisplay: formatDateDisplay(row.order_date),
    totalAmount: Number(row.total_amount ?? 0).toFixed(2),
    status: row.status || 'DRAFT',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists purchase orders with optional search, status filter, and pagination.
 */
async function getPurchaseOrders({
  search = '',
  status = '',
  companyId = null,
  warehouseId = null,
  supplierId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = [];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(po_number LIKE ? OR status LIKE ? OR warehouse_name LIKE ? OR supplier_name LIKE ?)');
    params.push(term, term, term, term);
  }

  if (status && String(status).trim() && String(status).trim().toUpperCase() !== 'ALL') {
    conditions.push('status = ?');
    params.push(String(status).trim().toUpperCase());
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (warehouseId !== null && warehouseId !== undefined && warehouseId !== '') {
    conditions.push('warehouse_id = ?');
    params.push(Number(warehouseId));
  }

  if (supplierId !== null && supplierId !== undefined && supplierId !== '') {
    conditions.push('supplier_id = ?');
    params.push(Number(supplierId));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM purchase_orders ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      warehouse_id,
      warehouse_name,
      supplier_id,
      supplier_name,
      po_number,
      order_date,
      total_amount,
      status,
      created_at,
      updated_at
     FROM purchase_orders
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapPurchaseOrderRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single purchase order by ID.
 */
async function getPurchaseOrderById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      warehouse_id,
      warehouse_name,
      supplier_id,
      supplier_name,
      po_number,
      order_date,
      total_amount,
      status,
      created_at,
      updated_at
     FROM purchase_orders
     WHERE id = ?
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapPurchaseOrderRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const warehouseId = Number(payload.warehouseId);
  const warehouseName =
    typeof payload.warehouseName === 'string' && payload.warehouseName.trim()
      ? payload.warehouseName.trim()
      : null;
  const supplierId = Number(payload.supplierId);
  const supplierName =
    typeof payload.supplierName === 'string' && payload.supplierName.trim()
      ? payload.supplierName.trim()
      : null;
  const poNumber = String(payload.poNumber || '').trim();
  const orderDate = formatDateIso(payload.orderDate);
  const totalAmount =
    payload.totalAmount !== undefined && payload.totalAmount !== null && payload.totalAmount !== ''
      ? Number(payload.totalAmount)
      : 0;
  const rawStatus = String(payload.status || 'DRAFT').trim().toUpperCase();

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
  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    const err = new Error('Valid supplierId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!poNumber || poNumber.length > 50) {
    const err = new Error('PO number is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!orderDate) {
    const err = new Error('Valid orderDate (YYYY-MM-DD) is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    const err = new Error('totalAmount must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!rawStatus || rawStatus.length > 30) {
    const err = new Error('Status is invalid (max 30 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    warehouseId,
    warehouseName,
    supplierId,
    supplierName,
    poNumber,
    orderDate,
    totalAmount: Number(totalAmount.toFixed(2)),
    status: rawStatus,
  };
}

/**
 * Creates a new purchase order.
 */
async function createPurchaseOrder(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM purchase_orders WHERE po_number = ? LIMIT 1',
    [data.poNumber]
  );
  if (dups.length > 0) {
    const err = new Error('PO number already exists.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO purchase_orders (
      company_id,
      warehouse_id,
      warehouse_name,
      supplier_id,
      supplier_name,
      po_number,
      order_date,
      total_amount,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.companyId,
      data.warehouseId,
      data.warehouseName,
      data.supplierId,
      data.supplierName,
      data.poNumber,
      data.orderDate,
      data.totalAmount,
      data.status,
    ]
  );

  return getPurchaseOrderById(result.insertId);
}

/**
 * Updates an existing purchase order.
 */
async function updatePurchaseOrder(id, payload = {}) {
  const existing = await getPurchaseOrderById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM purchase_orders WHERE po_number = ? AND id <> ? LIMIT 1',
    [data.poNumber, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('PO number already exists.');
    err.statusCode = 409;
    throw err;
  }

  await pool.query(
    `UPDATE purchase_orders
     SET
      company_id = ?,
      warehouse_id = ?,
      warehouse_name = ?,
      supplier_id = ?,
      supplier_name = ?,
      po_number = ?,
      order_date = ?,
      total_amount = ?,
      status = ?
     WHERE id = ?`,
    [
      data.companyId,
      data.warehouseId,
      data.warehouseName,
      data.supplierId,
      data.supplierName,
      data.poNumber,
      data.orderDate,
      data.totalAmount,
      data.status,
      Number(id),
    ]
  );

  return getPurchaseOrderById(id);
}

/**
 * Deletes a purchase order by ID.
 */
async function deletePurchaseOrder(id) {
  const [result] = await pool.query('DELETE FROM purchase_orders WHERE id = ?', [Number(id)]);
  return result.affectedRows > 0;
}

module.exports = {
  VALID_STATUSES,
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
};
