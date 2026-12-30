const { pool } = require('../../../../db');

const VALID_STATUSES = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

function toMySqlDateTime(value) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return `${value.trim()} 00:00:00`;
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 19).replace('T', ' ');
}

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

function mapServiceRequestRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    companyId: Number(row.company_id),
    customerId: Number(row.customer_id),
    projectId: row.project_id !== null && row.project_id !== undefined ? Number(row.project_id) : null,
    ticketNo: row.ticket_no,
    issueDescription: row.issue_description || '',
    scheduledDate: formatDateIso(row.scheduled_date),
    scheduledDateDisplay: formatDateDisplay(row.scheduled_date),
    assignedTechId:
      row.assigned_tech_id !== null && row.assigned_tech_id !== undefined
        ? Number(row.assigned_tech_id)
        : null,
    status: row.status || 'OPEN',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted service requests with optional search, status filter, foreign-key filters, and pagination.
 */
async function getServiceRequests({
  search = '',
  status = '',
  isActive = null,
  companyId = null,
  customerId = null,
  assignedTechId = null,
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
    conditions.push('(ticket_no LIKE ? OR issue_description LIKE ? OR status LIKE ?)');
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

  if (companyId !== null && companyId !== undefined && companyId !== '') {
    conditions.push('company_id = ?');
    params.push(Number(companyId));
  }

  if (customerId !== null && customerId !== undefined && customerId !== '') {
    conditions.push('customer_id = ?');
    params.push(Number(customerId));
  }

  if (assignedTechId !== null && assignedTechId !== undefined && assignedTechId !== '') {
    conditions.push('assigned_tech_id = ?');
    params.push(Number(assignedTechId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM service_requests ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      customer_id,
      project_id,
      ticket_no,
      issue_description,
      scheduled_date,
      assigned_tech_id,
      status,
      is_active,
      created_at,
      updated_at
     FROM service_requests
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapServiceRequestRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted service request by ID.
 */
async function getServiceRequestById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      company_id,
      customer_id,
      project_id,
      ticket_no,
      issue_description,
      scheduled_date,
      assigned_tech_id,
      status,
      is_active,
      created_at,
      updated_at
     FROM service_requests
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapServiceRequestRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const companyId = Number(payload.companyId);
  const customerId = Number(payload.customerId);
  const rawProjectId = payload.projectId;
  const projectId =
    rawProjectId !== undefined && rawProjectId !== null && rawProjectId !== '' && Number(rawProjectId) !== 0
      ? Number(rawProjectId)
      : null;
  const ticketNo = String(payload.ticketNo || '').trim();
  const issueDescription = String(payload.issueDescription || '').trim();
  const scheduledDate = payload.scheduledDate ? toMySqlDateTime(payload.scheduledDate) : null;
  const rawTechId = payload.assignedTechId;
  const assignedTechId =
    rawTechId !== undefined && rawTechId !== null && rawTechId !== '' && Number(rawTechId) !== 0
      ? Number(rawTechId)
      : null;
  const status = String(payload.status || 'OPEN').trim().toUpperCase();
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(companyId) || companyId <= 0) {
    const err = new Error('Valid companyId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(customerId) || customerId <= 0) {
    const err = new Error('Valid customerId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (projectId !== null && (!Number.isInteger(projectId) || projectId <= 0)) {
    const err = new Error('projectId must be a positive integer.');
    err.statusCode = 400;
    throw err;
  }
  if (!ticketNo || ticketNo.length > 50) {
    const err = new Error('Ticket number is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!issueDescription) {
    const err = new Error('Issue description is required.');
    err.statusCode = 400;
    throw err;
  }
  if (assignedTechId !== null && (!Number.isInteger(assignedTechId) || assignedTechId <= 0)) {
    const err = new Error('assignedTechId must be a positive integer.');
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
    customerId,
    projectId,
    ticketNo,
    issueDescription,
    scheduledDate,
    assignedTechId,
    status,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Ticket number already exists for this company.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error(
      'Invalid companyId, customerId, or assignedTechId (referenced record not found).'
    );
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new service request (or restores a soft-deleted row with same company_id + ticket_no).
 */
async function createServiceRequest(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM service_requests WHERE company_id = ? AND ticket_no = ? LIMIT 1',
    [data.companyId, data.ticketNo]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE service_requests
           SET
            customer_id = ?,
            project_id = ?,
            issue_description = ?,
            scheduled_date = ?,
            assigned_tech_id = ?,
            status = ?,
            is_active = ?,
            is_deleted = 0
           WHERE id = ?`,
          [
            data.customerId,
            data.projectId,
            data.issueDescription,
            data.scheduledDate,
            data.assignedTechId,
            data.status,
            data.isActive,
            existing[0].id,
          ]
        );
        return getServiceRequestById(existing[0].id);
      }
      const err = new Error('Ticket number already exists for this company.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO service_requests (
        company_id,
        customer_id,
        project_id,
        ticket_no,
        issue_description,
        scheduled_date,
        assigned_tech_id,
        status,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.companyId,
        data.customerId,
        data.projectId,
        data.ticketNo,
        data.issueDescription,
        data.scheduledDate,
        data.assignedTechId,
        data.status,
        data.isActive,
      ]
    );
    return getServiceRequestById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted service request.
 */
async function updateServiceRequest(id, payload = {}) {
  const existing = await getServiceRequestById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM service_requests WHERE company_id = ? AND ticket_no = ? AND id <> ? LIMIT 1',
    [data.companyId, data.ticketNo, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Ticket number already exists for this company.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE service_requests
       SET
        company_id = ?,
        customer_id = ?,
        project_id = ?,
        ticket_no = ?,
        issue_description = ?,
        scheduled_date = ?,
        assigned_tech_id = ?,
        status = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.companyId,
        data.customerId,
        data.projectId,
        data.ticketNo,
        data.issueDescription,
        data.scheduledDate,
        data.assignedTechId,
        data.status,
        data.isActive,
        Number(id),
      ]
    );
    return getServiceRequestById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a service request by ID.
 */
async function deleteServiceRequest(id) {
  const [result] = await pool.query(
    'UPDATE service_requests SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_STATUSES,
  getServiceRequests,
  getServiceRequestById,
  createServiceRequest,
  updateServiceRequest,
  deleteServiceRequest,
};
