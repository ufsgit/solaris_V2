const { pool } = require('../../../../db');

const VALID_STATUSES = ['pending', 'partial', 'paid', 'overdue', 'cancelled'];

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

function mapPurchaseInvoiceRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    supplierId: Number(row.supplier_id),
    supplierName: row.supplier_name || '',
    grnId: row.grn_id !== null && row.grn_id !== undefined ? Number(row.grn_id) : null,
    invoiceNo: row.invoice_no,
    invoiceDate: formatDateIso(row.invoice_date),
    invoiceDateDisplay: formatDateDisplay(row.invoice_date),
    taxAmount: Number(row.tax_amount ?? 0).toFixed(2),
    totalAmount: Number(row.total_amount ?? 0).toFixed(2),
    paidAmount: Number(row.paid_amount ?? 0).toFixed(2),
    status: row.status || 'pending',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists purchase invoices with optional search, status filter, and pagination.
 */
async function getPurchaseInvoices({
  search = '',
  status = '',
  companyId = null,
  supplierId = null,
  grnId = null,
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
    conditions.push('(invoice_no LIKE ? OR status LIKE ? OR company_name LIKE ? OR supplier_name LIKE ?)');
    params.push(term, term, term, term);
  }

  if (status && String(status).trim() && String(status).trim().toLowerCase() !== 'all') {
    conditions.push('status = ?');
    params.push(String(status).trim().toLowerCase());
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (supplierId !== null && supplierId !== undefined && supplierId !== '') {
    conditions.push('supplier_id = ?');
    params.push(Number(supplierId));
  }

  if (grnId !== null && grnId !== undefined && grnId !== '') {
    conditions.push('grn_id = ?');
    params.push(Number(grnId));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM purchase_invoices ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      supplier_id,
      supplier_name,
      grn_id,
      invoice_no,
      invoice_date,
      tax_amount,
      total_amount,
      paid_amount,
      status,
      created_at,
      updated_at
     FROM purchase_invoices
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapPurchaseInvoiceRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single purchase invoice by ID.
 */
async function getPurchaseInvoiceById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      supplier_id,
      supplier_name,
      grn_id,
      invoice_no,
      invoice_date,
      tax_amount,
      total_amount,
      paid_amount,
      status,
      created_at,
      updated_at
     FROM purchase_invoices
     WHERE id = ?
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapPurchaseInvoiceRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const supplierId = Number(payload.supplierId);
  const supplierName =
    typeof payload.supplierName === 'string' && payload.supplierName.trim()
      ? payload.supplierName.trim()
      : null;
  const rawGrn = payload.grnId;
  const grnId =
    rawGrn !== undefined && rawGrn !== null && rawGrn !== '' ? Number(rawGrn) : null;
  const invoiceNo = String(payload.invoiceNo || '').trim();
  const invoiceDate = formatDateIso(payload.invoiceDate);
  const taxAmount =
    payload.taxAmount !== undefined && payload.taxAmount !== null && payload.taxAmount !== ''
      ? Number(payload.taxAmount)
      : 0;
  const totalAmount =
    payload.totalAmount !== undefined && payload.totalAmount !== null && payload.totalAmount !== ''
      ? Number(payload.totalAmount)
      : 0;
  const paidAmount =
    payload.paidAmount !== undefined && payload.paidAmount !== null && payload.paidAmount !== ''
      ? Number(payload.paidAmount)
      : 0;
  const rawStatus = String(payload.status || 'pending').trim().toLowerCase();

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    const err = new Error('Valid supplierId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (grnId !== null && (!Number.isInteger(grnId) || grnId <= 0)) {
    const err = new Error('grnId must be a positive integer.');
    err.statusCode = 400;
    throw err;
  }
  if (!invoiceNo || invoiceNo.length > 100) {
    const err = new Error('Invoice number is required (max 100 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!invoiceDate) {
    const err = new Error('Valid invoiceDate (YYYY-MM-DD) is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(taxAmount) || taxAmount < 0) {
    const err = new Error('taxAmount must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    const err = new Error('totalAmount must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(paidAmount) || paidAmount < 0) {
    const err = new Error('paidAmount must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!rawStatus || rawStatus.length > 50) {
    const err = new Error('Status is invalid (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    supplierId,
    supplierName,
    grnId,
    invoiceNo,
    invoiceDate,
    taxAmount: Number(taxAmount.toFixed(2)),
    totalAmount: Number(totalAmount.toFixed(2)),
    paidAmount: Number(paidAmount.toFixed(2)),
    status: rawStatus,
  };
}

/**
 * Creates a new purchase invoice.
 */
async function createPurchaseInvoice(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [result] = await pool.query(
    `INSERT INTO purchase_invoices (
      company_id,
      company_name,
      supplier_id,
      supplier_name,
      grn_id,
      invoice_no,
      invoice_date,
      tax_amount,
      total_amount,
      paid_amount,
      status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.companyId,
      data.companyName,
      data.supplierId,
      data.supplierName,
      data.grnId,
      data.invoiceNo,
      data.invoiceDate,
      data.taxAmount,
      data.totalAmount,
      data.paidAmount,
      data.status,
    ]
  );

  return getPurchaseInvoiceById(result.insertId);
}

/**
 * Updates an existing purchase invoice.
 */
async function updatePurchaseInvoice(id, payload = {}) {
  const existing = await getPurchaseInvoiceById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  await pool.query(
    `UPDATE purchase_invoices
     SET
      company_id = ?,
      company_name = ?,
      supplier_id = ?,
      supplier_name = ?,
      grn_id = ?,
      invoice_no = ?,
      invoice_date = ?,
      tax_amount = ?,
      total_amount = ?,
      paid_amount = ?,
      status = ?
     WHERE id = ?`,
    [
      data.companyId,
      data.companyName,
      data.supplierId,
      data.supplierName,
      data.grnId,
      data.invoiceNo,
      data.invoiceDate,
      data.taxAmount,
      data.totalAmount,
      data.paidAmount,
      data.status,
      Number(id),
    ]
  );

  return getPurchaseInvoiceById(id);
}

/**
 * Deletes a purchase invoice by ID.
 */
async function deletePurchaseInvoice(id) {
  const [result] = await pool.query('DELETE FROM purchase_invoices WHERE id = ?', [Number(id)]);
  return result.affectedRows > 0;
}

module.exports = {
  VALID_STATUSES,
  getPurchaseInvoices,
  getPurchaseInvoiceById,
  createPurchaseInvoice,
  updatePurchaseInvoice,
  deletePurchaseInvoice,
};
