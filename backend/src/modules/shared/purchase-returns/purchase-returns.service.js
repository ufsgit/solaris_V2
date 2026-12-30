const { pool } = require('../../../../db');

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

function mapPurchaseReturnRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    purchaseInvoiceId: Number(row.purchase_invoice_id),
    invoiceNo: row.invoice_no || '',
    debitNoteNo: row.debit_note_no,
    returnDate: formatDateIso(row.return_date),
    returnDateDisplay: formatDateDisplay(row.return_date),
    totalAmount: Number(row.total_amount ?? 0).toFixed(2),
    reason: row.reason || '',
  };
}

/**
 * Lists purchase returns with optional search, filters, and pagination.
 */
async function getPurchaseReturns({
  search = '',
  companyId = null,
  purchaseInvoiceId = null,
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
    conditions.push('(debit_note_no LIKE ? OR reason LIKE ? OR company_name LIKE ? OR invoice_no LIKE ?)');
    params.push(term, term, term, term);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (purchaseInvoiceId !== null && purchaseInvoiceId !== undefined && purchaseInvoiceId !== '') {
    conditions.push('purchase_invoice_id = ?');
    params.push(Number(purchaseInvoiceId));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM purchase_returns ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      purchase_invoice_id,
      invoice_no,
      debit_note_no,
      return_date,
      total_amount,
      reason
     FROM purchase_returns
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapPurchaseReturnRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single purchase return by ID.
 */
async function getPurchaseReturnById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      purchase_invoice_id,
      invoice_no,
      debit_note_no,
      return_date,
      total_amount,
      reason
     FROM purchase_returns
     WHERE id = ?
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapPurchaseReturnRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const purchaseInvoiceId = Number(payload.purchaseInvoiceId);
  const invoiceNo =
    typeof payload.invoiceNo === 'string' && payload.invoiceNo.trim()
      ? payload.invoiceNo.trim()
      : null;
  const debitNoteNo = String(payload.debitNoteNo || '').trim();
  const returnDate = formatDateIso(payload.returnDate);
  const totalAmount =
    payload.totalAmount !== undefined && payload.totalAmount !== null && payload.totalAmount !== ''
      ? Number(payload.totalAmount)
      : 0;
  const reason =
    payload.reason !== undefined && payload.reason !== null ? String(payload.reason).trim() : null;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(purchaseInvoiceId) || purchaseInvoiceId <= 0) {
    const err = new Error('Valid purchaseInvoiceId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!debitNoteNo || debitNoteNo.length > 50) {
    const err = new Error('Debit note number is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!returnDate) {
    const err = new Error('Valid returnDate (YYYY-MM-DD) is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(totalAmount) || totalAmount < 0) {
    const err = new Error('totalAmount must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    purchaseInvoiceId,
    invoiceNo,
    debitNoteNo,
    returnDate,
    totalAmount: Number(totalAmount.toFixed(2)),
    reason: reason || null,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId or purchaseInvoiceId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new purchase return.
 */
async function createPurchaseReturn(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  try {
    const [result] = await pool.query(
      `INSERT INTO purchase_returns (
        company_id,
        company_name,
        purchase_invoice_id,
        invoice_no,
        debit_note_no,
        return_date,
        total_amount,
        reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.companyId,
        data.companyName,
        data.purchaseInvoiceId,
        data.invoiceNo,
        data.debitNoteNo,
        data.returnDate,
        data.totalAmount,
        data.reason,
      ]
    );
    return getPurchaseReturnById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing purchase return.
 */
async function updatePurchaseReturn(id, payload = {}) {
  const existing = await getPurchaseReturnById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  try {
    await pool.query(
      `UPDATE purchase_returns
       SET
        company_id = ?,
        company_name = ?,
        purchase_invoice_id = ?,
        invoice_no = ?,
        debit_note_no = ?,
        return_date = ?,
        total_amount = ?,
        reason = ?
       WHERE id = ?`,
      [
        data.companyId,
        data.companyName,
        data.purchaseInvoiceId,
        data.invoiceNo,
        data.debitNoteNo,
        data.returnDate,
        data.totalAmount,
        data.reason,
        Number(id),
      ]
    );
    return getPurchaseReturnById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Deletes a purchase return by ID.
 */
async function deletePurchaseReturn(id) {
  const [result] = await pool.query('DELETE FROM purchase_returns WHERE id = ?', [Number(id)]);
  return result.affectedRows > 0;
}

module.exports = {
  getPurchaseReturns,
  getPurchaseReturnById,
  createPurchaseReturn,
  updatePurchaseReturn,
  deletePurchaseReturn,
};
