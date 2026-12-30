const { pool } = require('../../../../db');

const VALID_STATUSES = ['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

function toMySqlDateTime(value) {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 19).replace('T', ' ');
}

function formatDateTimeDisplay(value) {
  if (!value) return '—';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function mapJobCardRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    serviceRequestId: Number(row.service_request_id),
    jobCardNo: row.job_card_no,
    technicianId: Number(row.technician_id),
    startedAt: row.started_at || null,
    startedAtDisplay: formatDateTimeDisplay(row.started_at),
    completedAt: row.completed_at || null,
    completedAtDisplay: formatDateTimeDisplay(row.completed_at),
    labourCharges: Number(row.labour_charges ?? 0).toFixed(2),
    customerSignatureUrl: row.customer_signature_url || '',
    feedback: row.feedback || '',
    status: row.status || 'OPEN',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted job cards with optional search, status filter, foreign-key filters, and pagination.
 */
async function getJobCards({
  search = '',
  status = '',
  isActive = null,
  serviceRequestId = null,
  technicianId = null,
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
    conditions.push('(job_card_no LIKE ? OR feedback LIKE ? OR status LIKE ?)');
    params.push(term, term, term);
  }

  if (status && String(status).trim() && String(status).trim().toUpperCase() !== 'ALL') {
    conditions.push('status = ?');
    params.push(String(status).trim().toUpperCase());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (serviceRequestId !== null && serviceRequestId !== undefined && serviceRequestId !== '') {
    conditions.push('service_request_id = ?');
    params.push(Number(serviceRequestId));
  }

  if (technicianId !== null && technicianId !== undefined && technicianId !== '') {
    conditions.push('technician_id = ?');
    params.push(Number(technicianId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM job_cards ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      service_request_id,
      job_card_no,
      technician_id,
      started_at,
      completed_at,
      labour_charges,
      customer_signature_url,
      feedback,
      status,
      is_active,
      created_at,
      updated_at
     FROM job_cards
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapJobCardRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted job card by ID.
 */
async function getJobCardById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      service_request_id,
      job_card_no,
      technician_id,
      started_at,
      completed_at,
      labour_charges,
      customer_signature_url,
      feedback,
      status,
      is_active,
      created_at,
      updated_at
     FROM job_cards
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapJobCardRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}, existing = null) {
  const serviceRequestId = Number(payload.serviceRequestId);
  const jobCardNo = String(payload.jobCardNo || '').trim();
  const technicianId = Number(payload.technicianId);
  const labourCharges =
    payload.labourCharges !== undefined &&
    payload.labourCharges !== null &&
    payload.labourCharges !== ''
      ? Number(payload.labourCharges)
      : 0;
  const customerSignatureUrl =
    payload.customerSignatureUrl !== undefined && payload.customerSignatureUrl !== null
      ? String(payload.customerSignatureUrl).trim()
      : '';
  const feedback =
    payload.feedback !== undefined && payload.feedback !== null
      ? String(payload.feedback).trim()
      : '';
  const status = String(payload.status || 'OPEN').trim().toUpperCase();
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(serviceRequestId) || serviceRequestId <= 0) {
    const err = new Error('Valid serviceRequestId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!jobCardNo || jobCardNo.length > 50) {
    const err = new Error('Job card number is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(technicianId) || technicianId <= 0) {
    const err = new Error('Valid technicianId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isFinite(labourCharges) || labourCharges < 0) {
    const err = new Error('labourCharges must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (customerSignatureUrl.length > 500) {
    const err = new Error('customerSignatureUrl must be at most 500 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (!status || status.length > 30) {
    const err = new Error('Status is invalid (max 30 characters).');
    err.statusCode = 400;
    throw err;
  }

  const nowSql = toMySqlDateTime(new Date());
  let startedAt =
    payload.startedAt !== undefined
      ? toMySqlDateTime(payload.startedAt)
      : toMySqlDateTime(existing?.startedAt);
  let completedAt =
    payload.completedAt !== undefined
      ? toMySqlDateTime(payload.completedAt)
      : toMySqlDateTime(existing?.completedAt);

  if (status === 'IN_PROGRESS' && !startedAt) {
    startedAt = nowSql;
  }
  if (status === 'COMPLETED') {
    if (!startedAt) startedAt = nowSql;
    if (!completedAt) completedAt = nowSql;
  }

  return {
    serviceRequestId,
    jobCardNo,
    technicianId,
    startedAt,
    completedAt,
    labourCharges: Number(labourCharges.toFixed(2)),
    customerSignatureUrl: customerSignatureUrl || null,
    feedback: feedback || null,
    status,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Job card number already exists.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid serviceRequestId or technicianId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new job card (or restores a soft-deleted row with the same job_card_no).
 */
async function createJobCard(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM job_cards WHERE job_card_no = ? LIMIT 1',
    [data.jobCardNo]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE job_cards
           SET
            service_request_id = ?,
            technician_id = ?,
            started_at = ?,
            completed_at = ?,
            labour_charges = ?,
            customer_signature_url = ?,
            feedback = ?,
            status = ?,
            is_active = ?,
            is_deleted = 0
           WHERE id = ?`,
          [
            data.serviceRequestId,
            data.technicianId,
            data.startedAt,
            data.completedAt,
            data.labourCharges,
            data.customerSignatureUrl,
            data.feedback,
            data.status,
            data.isActive,
            existing[0].id,
          ]
        );
        return getJobCardById(existing[0].id);
      }
      const err = new Error('Job card number already exists.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO job_cards (
        service_request_id,
        job_card_no,
        technician_id,
        started_at,
        completed_at,
        labour_charges,
        customer_signature_url,
        feedback,
        status,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.serviceRequestId,
        data.jobCardNo,
        data.technicianId,
        data.startedAt,
        data.completedAt,
        data.labourCharges,
        data.customerSignatureUrl,
        data.feedback,
        data.status,
        data.isActive,
      ]
    );
    return getJobCardById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted job card.
 */
async function updateJobCard(id, payload = {}) {
  const existing = await getJobCardById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload, existing);

  const [dups] = await pool.query(
    'SELECT id FROM job_cards WHERE job_card_no = ? AND id <> ? LIMIT 1',
    [data.jobCardNo, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Job card number already exists.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE job_cards
       SET
        service_request_id = ?,
        job_card_no = ?,
        technician_id = ?,
        started_at = ?,
        completed_at = ?,
        labour_charges = ?,
        customer_signature_url = ?,
        feedback = ?,
        status = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.serviceRequestId,
        data.jobCardNo,
        data.technicianId,
        data.startedAt,
        data.completedAt,
        data.labourCharges,
        data.customerSignatureUrl,
        data.feedback,
        data.status,
        data.isActive,
        Number(id),
      ]
    );
    return getJobCardById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a job card by ID.
 */
async function deleteJobCard(id) {
  const [result] = await pool.query(
    'UPDATE job_cards SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_STATUSES,
  getJobCards,
  getJobCardById,
  createJobCard,
  updateJobCard,
  deleteJobCard,
};
