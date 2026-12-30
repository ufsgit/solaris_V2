const { pool } = require('../../../../db');

const VALID_PARTY_TYPES = ['customer', 'supplier'];
const VALID_PAYMENT_TYPES = ['receipt', 'payout', 'advance'];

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

function mapPaymentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    companyName: row.company_name || '',
    partyType: row.party_type,
    partyId: Number(row.party_id),
    partyName: row.party_name || '',
    paymentType: row.payment_type,
    amount: Number(row.amount ?? 0).toFixed(2),
    paymentMode: row.payment_mode || '',
    paymentDate: formatDateIso(row.payment_date),
    paymentDateDisplay: formatDateDisplay(row.payment_date),
    referenceNo: row.reference_no || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted payments with optional filters and pagination.
 */
async function getPayments({
  search = '',
  partyType = '',
  paymentType = '',
  isActive = null,
  companyId = null,
  partyId = null,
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
    conditions.push('(payment_mode LIKE ? OR reference_no LIKE ? OR company_name LIKE ? OR party_name LIKE ?)');
    params.push(term, term, term, term);
  }

  if (partyType && VALID_PARTY_TYPES.includes(String(partyType).trim().toLowerCase())) {
    conditions.push('party_type = ?');
    params.push(String(partyType).trim().toLowerCase());
  }

  if (paymentType && VALID_PAYMENT_TYPES.includes(String(paymentType).trim().toLowerCase())) {
    conditions.push('payment_type = ?');
    params.push(String(paymentType).trim().toLowerCase());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (partyId !== null && partyId !== undefined && partyId !== '') {
    conditions.push('party_id = ?');
    params.push(Number(partyId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM payments ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      party_type,
      party_id,
      party_name,
      payment_type,
      amount,
      payment_mode,
      payment_date,
      reference_no,
      is_active,
      created_at,
      updated_at
     FROM payments
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapPaymentRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted payment by ID.
 */
async function getPaymentById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      company_name,
      party_type,
      party_id,
      party_name,
      payment_type,
      amount,
      payment_mode,
      payment_date,
      reference_no,
      is_active,
      created_at,
      updated_at
     FROM payments
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapPaymentRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const companyName =
    typeof payload.companyName === 'string' && payload.companyName.trim()
      ? payload.companyName.trim()
      : null;
  const partyType = String(payload.partyType || '').trim().toLowerCase();
  const partyId = Number(payload.partyId);
  const partyName =
    typeof payload.partyName === 'string' && payload.partyName.trim()
      ? payload.partyName.trim()
      : null;
  const paymentType = String(payload.paymentType || '').trim().toLowerCase();
  const amount =
    payload.amount !== undefined && payload.amount !== null && payload.amount !== ''
      ? Number(payload.amount)
      : 0;
  const paymentMode = String(payload.paymentMode || '').trim();
  const paymentDate = formatDateIso(payload.paymentDate);
  const referenceNo =
    payload.referenceNo !== undefined && payload.referenceNo !== null
      ? String(payload.referenceNo).trim()
      : '';
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_PARTY_TYPES.includes(partyType)) {
    const err = new Error('partyType must be either "customer" or "supplier".');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(partyId) || partyId <= 0) {
    const err = new Error('Valid partyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_PAYMENT_TYPES.includes(paymentType)) {
    const err = new Error('paymentType must be one of: receipt, payout, advance.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(amount) || amount < 0) {
    const err = new Error('amount must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!paymentMode || paymentMode.length > 50) {
    const err = new Error('Payment mode is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!paymentDate) {
    const err = new Error('Valid paymentDate (YYYY-MM-DD) is required.');
    err.statusCode = 400;
    throw err;
  }
  if (referenceNo.length > 100) {
    const err = new Error('Reference no must be at most 100 characters.');
    err.statusCode = 400;
    throw err;
  }

  return {
    companyId,
    companyName,
    partyType,
    partyId,
    partyName,
    paymentType,
    amount: Number(amount.toFixed(2)),
    paymentMode,
    paymentDate,
    referenceNo: referenceNo || null,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid companyId (referenced company not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new payment.
 */
async function createPayment(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  try {
    const [result] = await pool.query(
      `INSERT INTO payments (
        company_id,
        company_name,
        party_type,
        party_id,
        party_name,
        payment_type,
        amount,
        payment_mode,
        payment_date,
        reference_no,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.companyName,
        data.partyType,
        data.partyId,
        data.partyName,
        data.paymentType,
        data.amount,
        data.paymentMode,
        data.paymentDate,
        data.referenceNo,
        data.isActive,
      ]
    );
    return getPaymentById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted payment.
 */
async function updatePayment(id, payload = {}) {
  const existing = await getPaymentById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  try {
    await pool.query(
      `UPDATE payments
       SET
        company_id = ?,
        company_name = ?,
        party_type = ?,
        party_id = ?,
        party_name = ?,
        payment_type = ?,
        amount = ?,
        payment_mode = ?,
        payment_date = ?,
        reference_no = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        data.companyName,
        data.partyType,
        data.partyId,
        data.partyName,
        data.paymentType,
        data.amount,
        data.paymentMode,
        data.paymentDate,
        data.referenceNo,
        data.isActive,
        Number(id),
      ]
    );
    return getPaymentById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a payment by ID.
 */
async function deletePayment(id) {
  const [result] = await pool.query(
    'UPDATE payments SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_PARTY_TYPES,
  VALID_PAYMENT_TYPES,
  getPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
};
