const { pool } = require('../../../../db');

const VALID_LOG_TYPES = ['maintenance', 'fuel', 'trip'];

function toMySqlDate(value) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    return value.trim();
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 10);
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

function mapVehicleLogRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    vehicleId: Number(row.vehicle_id),
    vehicleRegNumber: row.vehicle_reg_number || '',
    vehicleModel: row.vehicle_model || '',
    serviceRequestId:
      row.service_request_id !== null && row.service_request_id !== undefined
        ? Number(row.service_request_id)
        : null,
    serviceRequestTicketNo: row.service_request_ticket_no || '',
    logType: row.log_type || 'maintenance',
    cost: Number(row.cost ?? 0).toFixed(2),
    logDate: toMySqlDate(row.log_date),
    logDateDisplay: formatDateDisplay(row.log_date),
    notes: row.notes || '',
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted vehicle logs with optional search, logType, active, vehicleId, serviceRequestId filters, and pagination.
 */
async function getVehicleLogs({
  search = '',
  logType = '',
  isActive = null,
  vehicleId = null,
  serviceRequestId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['vl.is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push(
      '(v.reg_number LIKE ? OR v.model LIKE ? OR sr.ticket_no LIKE ? OR vl.notes LIKE ?)'
    );
    params.push(term, term, term, term);
  }

  if (logType && VALID_LOG_TYPES.includes(String(logType).trim().toLowerCase())) {
    conditions.push('vl.log_type = ?');
    params.push(String(logType).trim().toLowerCase());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('vl.is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (vehicleId !== null && vehicleId !== undefined && vehicleId !== '') {
    conditions.push('vl.vehicle_id = ?');
    params.push(Number(vehicleId));
  }

  if (serviceRequestId !== null && serviceRequestId !== undefined && serviceRequestId !== '') {
    conditions.push('vl.service_request_id = ?');
    params.push(Number(serviceRequestId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM vehicle_logs vl
     LEFT JOIN vehicles v ON v.id = vl.vehicle_id
     LEFT JOIN service_requests sr ON sr.id = vl.service_request_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      vl.id,
      vl.vehicle_id,
      v.reg_number AS vehicle_reg_number,
      v.model AS vehicle_model,
      vl.service_request_id,
      sr.ticket_no AS service_request_ticket_no,
      vl.log_type,
      vl.cost,
      vl.log_date,
      vl.notes,
      vl.is_active,
      vl.created_at,
      vl.updated_at
     FROM vehicle_logs vl
     LEFT JOIN vehicles v ON v.id = vl.vehicle_id
     LEFT JOIN service_requests sr ON sr.id = vl.service_request_id
     ${whereClause}
     ORDER BY vl.log_date DESC, vl.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapVehicleLogRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted vehicle log by ID.
 */
async function getVehicleLogById(id) {
  const [rows] = await pool.query(
    `SELECT
      vl.id,
      vl.vehicle_id,
      v.reg_number AS vehicle_reg_number,
      v.model AS vehicle_model,
      vl.service_request_id,
      sr.ticket_no AS service_request_ticket_no,
      vl.log_type,
      vl.cost,
      vl.log_date,
      vl.notes,
      vl.is_active,
      vl.created_at,
      vl.updated_at
     FROM vehicle_logs vl
     LEFT JOIN vehicles v ON v.id = vl.vehicle_id
     LEFT JOIN service_requests sr ON sr.id = vl.service_request_id
     WHERE vl.id = ? AND vl.is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapVehicleLogRow(rows[0]) : null;
}

async function assertReferencesExist(vehicleId, serviceRequestId) {
  const [[vRow]] = await pool.query(
    'SELECT id FROM vehicles WHERE id = ? AND is_deleted = 0 LIMIT 1',
    [vehicleId]
  );
  if (!vRow) {
    const err = new Error('Selected vehicle was not found.');
    err.statusCode = 400;
    throw err;
  }

  if (serviceRequestId !== null) {
    const [[srRow]] = await pool.query(
      'SELECT id FROM service_requests WHERE id = ? AND is_deleted = 0 LIMIT 1',
      [serviceRequestId]
    );
    if (!srRow) {
      const err = new Error('Selected service request was not found.');
      err.statusCode = 400;
      throw err;
    }
  }
}

/**
 * Creates a new vehicle log record.
 */
async function createVehicleLog(payload = {}) {
  const vehicleId = Number(payload.vehicleId);
  const serviceRequestId =
    payload.serviceRequestId !== null &&
    payload.serviceRequestId !== undefined &&
    payload.serviceRequestId !== ''
      ? Number(payload.serviceRequestId)
      : null;
  const logType = payload.logType ? String(payload.logType).trim().toLowerCase() : '';
  const cost = payload.cost !== undefined && payload.cost !== '' ? Number(payload.cost) : 0;
  const logDate = toMySqlDate(payload.logDate);
  const notes =
    typeof payload.notes === 'string' && payload.notes.trim() ? payload.notes.trim() : null;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    const err = new Error('Valid vehicleId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (serviceRequestId !== null && (!Number.isInteger(serviceRequestId) || serviceRequestId <= 0)) {
    const err = new Error('serviceRequestId must be a valid ID.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_LOG_TYPES.includes(logType)) {
    const err = new Error(`logType must be one of: ${VALID_LOG_TYPES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(cost) || cost < 0) {
    const err = new Error('cost must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!logDate) {
    const err = new Error('Valid logDate (YYYY-MM-DD) is required.');
    err.statusCode = 400;
    throw err;
  }

  await assertReferencesExist(vehicleId, serviceRequestId);

  const [insertRes] = await pool.query(
    `INSERT INTO vehicle_logs (vehicle_id, service_request_id, log_type, cost, log_date, notes, is_active, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
    [vehicleId, serviceRequestId, logType, cost.toFixed(2), logDate, notes, isActive]
  );

  return getVehicleLogById(insertRes.insertId);
}

/**
 * Updates an existing non-deleted vehicle log record.
 */
async function updateVehicleLog(id, payload = {}) {
  const existing = await getVehicleLogById(id);
  if (!existing) return null;

  const vehicleId =
    payload.vehicleId !== undefined ? Number(payload.vehicleId) : existing.vehicleId;
  const serviceRequestId =
    payload.serviceRequestId !== undefined
      ? payload.serviceRequestId !== null && payload.serviceRequestId !== ''
        ? Number(payload.serviceRequestId)
        : null
      : existing.serviceRequestId;
  const logType =
    payload.logType !== undefined
      ? String(payload.logType).trim().toLowerCase()
      : existing.logType;
  const cost =
    payload.cost !== undefined && payload.cost !== ''
      ? Number(payload.cost)
      : Number(existing.cost);
  const logDate =
    payload.logDate !== undefined ? toMySqlDate(payload.logDate) : existing.logDate;
  const notes =
    payload.notes !== undefined
      ? payload.notes && String(payload.notes).trim()
        ? String(payload.notes).trim()
        : null
      : existing.notes || null;
  const isActive =
    payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.isActive ? 1 : 0;

  if (!Number.isInteger(vehicleId) || vehicleId <= 0) {
    const err = new Error('Valid vehicleId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (serviceRequestId !== null && (!Number.isInteger(serviceRequestId) || serviceRequestId <= 0)) {
    const err = new Error('serviceRequestId must be a valid ID.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_LOG_TYPES.includes(logType)) {
    const err = new Error(`logType must be one of: ${VALID_LOG_TYPES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(cost) || cost < 0) {
    const err = new Error('cost must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (!logDate) {
    const err = new Error('Valid logDate (YYYY-MM-DD) is required.');
    err.statusCode = 400;
    throw err;
  }

  await assertReferencesExist(vehicleId, serviceRequestId);

  await pool.query(
    `UPDATE vehicle_logs
     SET vehicle_id = ?, service_request_id = ?, log_type = ?, cost = ?, log_date = ?, notes = ?, is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [vehicleId, serviceRequestId, logType, cost.toFixed(2), logDate, notes, isActive, Number(id)]
  );

  return getVehicleLogById(id);
}

/**
 * Soft deletes a vehicle log record.
 */
async function deleteVehicleLog(id) {
  const [result] = await pool.query(
    'UPDATE vehicle_logs SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_LOG_TYPES,
  getVehicleLogs,
  getVehicleLogById,
  createVehicleLog,
  updateVehicleLog,
  deleteVehicleLog,
};
