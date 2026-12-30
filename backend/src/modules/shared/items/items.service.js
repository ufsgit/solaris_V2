const { pool } = require('../../../../db');

function mapItemRow(row) {
  return {
    id: Number(row.id),
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    categoryId: row.category_id !== null && row.category_id !== undefined ? Number(row.category_id) : null,
    categoryName: row.category_name || '',
    sku: row.sku || '',
    name: row.name || '',
    unit: row.unit || '',
    hsnCode: row.hsn_code || '',
    gstRate: Number(row.gst_rate ?? 0),
    purchasePrice: Number(row.purchase_price ?? 0),
    sellingPrice: Number(row.selling_price ?? 0),
    isActive: Number(row.is_active) === 1,
  };
}

function cleanStr(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function toDecimal(value, fallback = 0) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

async function listCompanies() {
  const [rows] = await pool.query(
    `SELECT company_id AS id, company_name AS name
     FROM companies
     WHERE is_deleted = 0
     ORDER BY company_name ASC`
  );
  return rows;
}

async function listItems({ companyId } = {}) {
  const params = [];
  let whereClause = 'WHERE i.is_deleted = 0';

  if (companyId !== undefined && companyId !== null && companyId !== '') {
    const cid = Number(companyId);
    if (Number.isInteger(cid) && cid > 0) {
      whereClause += ' AND i.company_id = ?';
      params.push(cid);
    }
  }

  const [rows] = await pool.query(
    `SELECT
       i.id,
       i.company_id,
       c.company_name,
       i.category_id,
       i.category_name,
       i.sku,
       i.name,
       i.unit,
       i.hsn_code,
       i.gst_rate,
       i.purchase_price,
       i.selling_price,
       i.is_active
     FROM items i
     LEFT JOIN companies c ON c.company_id = i.company_id
     ${whereClause}
     ORDER BY i.id DESC`,
    params
  );

  return rows.map(mapItemRow);
}

async function getItemById(id) {
  const [rows] = await pool.query(
    `SELECT
       i.id,
       i.company_id,
       c.company_name,
       i.category_id,
       i.category_name,
       i.sku,
       i.name,
       i.unit,
       i.hsn_code,
       i.gst_rate,
       i.purchase_price,
       i.selling_price,
       i.is_active
     FROM items i
     LEFT JOIN companies c ON c.company_id = i.company_id
     WHERE i.id = ? AND i.is_deleted = 0
     LIMIT 1`,
    [id]
  );

  if (rows.length === 0) return null;
  return mapItemRow(rows[0]);
}

async function createItem(payload) {
  const companyId = Number(payload.companyId);
  const categoryId =
    payload.categoryId !== null && payload.categoryId !== undefined && payload.categoryId !== ''
      ? Number(payload.categoryId)
      : null;
  const categoryName = cleanStr(payload.categoryName);
  const sku = cleanStr(payload.sku) || '';
  const name = cleanStr(payload.name) || '';
  const unit = cleanStr(payload.unit) || '';
  const hsnCode = cleanStr(payload.hsnCode);
  const gstRate = toDecimal(payload.gstRate, 0);
  const purchasePrice = toDecimal(payload.purchasePrice, 0);
  const sellingPrice = toDecimal(payload.sellingPrice, 0);
  const isBundle = payload.isBundle ? 1 : 0;
  const isActive = payload.isActive === false ? 0 : 1;

  const [existingSku] = await pool.query(
    `SELECT id FROM items WHERE company_id = ? AND sku = ? AND is_deleted = 0 LIMIT 1`,
    [companyId, sku]
  );
  if (existingSku.length > 0) {
    const err = new Error('An item with this SKU already exists for the selected company.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO items (
       company_id,
       category_id,
       category_name,
       sku,
       name,
       unit,
       hsn_code,
       gst_rate,
       purchase_price,
       selling_price,
       is_active,
       is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      companyId,
      categoryId,
      categoryName,
      sku,
      name,
      unit,
      hsnCode,
      gstRate,
      purchasePrice,
      sellingPrice,
      isActive,
    ]
  );

  return getItemById(result.insertId);
}

async function updateItem(id, payload) {
  const existing = await getItemById(id);
  if (!existing) {
    const err = new Error('Item not found.');
    err.statusCode = 404;
    throw err;
  }

  const companyId = Number(payload.companyId);
  const categoryId =
    payload.categoryId !== null && payload.categoryId !== undefined && payload.categoryId !== ''
      ? Number(payload.categoryId)
      : null;
  const categoryName = cleanStr(payload.categoryName);
  const sku = cleanStr(payload.sku) || '';
  const name = cleanStr(payload.name) || '';
  const unit = cleanStr(payload.unit) || '';
  const hsnCode = cleanStr(payload.hsnCode);
  const gstRate = toDecimal(payload.gstRate, 0);
  const purchasePrice = toDecimal(payload.purchasePrice, 0);
  const sellingPrice = toDecimal(payload.sellingPrice, 0);
  const isBundle = payload.isBundle ? 1 : 0;
  const isActive = payload.isActive === false ? 0 : 1;

  const [duplicateSku] = await pool.query(
    `SELECT id FROM items WHERE company_id = ? AND sku = ? AND id <> ? AND is_deleted = 0 LIMIT 1`,
    [companyId, sku, id]
  );
  if (duplicateSku.length > 0) {
    const err = new Error('An item with this SKU already exists for the selected company.');
    err.statusCode = 409;
    throw err;
  }

  await pool.query(
    `UPDATE items
     SET
       company_id = ?,
       category_id = ?,
       category_name = ?,
       sku = ?,
       name = ?,
       unit = ?,
       hsn_code = ?,
       gst_rate = ?,
       purchase_price = ?,
       selling_price = ?,
       is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [
      companyId,
      categoryId,
      categoryName,
      sku,
      name,
      unit,
      hsnCode,
      gstRate,
      purchasePrice,
      sellingPrice,
      isActive,
      id,
    ]
  );

  return getItemById(id);
}

async function updateItemStatus(id, isActive) {
  const [result] = await pool.query(
    `UPDATE items SET is_active = ? WHERE id = ? AND is_deleted = 0`,
    [isActive ? 1 : 0, id]
  );
  if (result.affectedRows === 0) {
    const err = new Error('Item not found.');
    err.statusCode = 404;
    throw err;
  }
  return getItemById(id);
}

async function deleteItem(id) {
  const [result] = await pool.query(
    `UPDATE items SET is_deleted = 1 WHERE id = ? AND is_deleted = 0`,
    [id]
  );
  if (result.affectedRows === 0) {
    const err = new Error('Item not found.');
    err.statusCode = 404;
    throw err;
  }
  return true;
}

module.exports = {
  listCompanies,
  listItems,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
};
