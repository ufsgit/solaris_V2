const { pool } = require('../../../../db');

const VALID_STATUSES = ['requested', 'dispatched', 'received'];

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

function toMySqlDateTime(value) {
  if (!value) return null;
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toISOString().slice(0, 19).replace('T', ' ');
}

function mapStockTransferRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    fromWarehouseId: Number(row.from_warehouse_id),
    fromWarehouseName: row.from_warehouse_name || '',
    toWarehouseId: Number(row.to_warehouse_id),
    toWarehouseName: row.to_warehouse_name || '',
    transferNo: row.transfer_no,
    status: row.status || 'requested',
    dispatchedAt: row.dispatched_at || null,
    dispatchedAtDisplay: formatDateTimeDisplay(row.dispatched_at),
    receivedAt: row.received_at || null,
    receivedAtDisplay: formatDateTimeDisplay(row.received_at),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted stock transfers with optional search, status filter, warehouse filters, and pagination.
 */
async function getStockTransfers({
  search = '',
  status = '',
  fromWarehouseId = null,
  toWarehouseId = null,
  isActive = null,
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
    conditions.push('(transfer_no LIKE ? OR status LIKE ? OR from_warehouse_name LIKE ? OR to_warehouse_name LIKE ?)');
    params.push(term, term, term, term);
  }

  if (status && VALID_STATUSES.includes(String(status).trim().toLowerCase())) {
    conditions.push('status = ?');
    params.push(String(status).trim().toLowerCase());
  }

  if (fromWarehouseId !== null && fromWarehouseId !== undefined && fromWarehouseId !== '') {
    conditions.push('from_warehouse_id = ?');
    params.push(Number(fromWarehouseId));
  }

  if (toWarehouseId !== null && toWarehouseId !== undefined && toWarehouseId !== '') {
    conditions.push('to_warehouse_id = ?');
    params.push(Number(toWarehouseId));
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM stock_transfers ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      from_warehouse_id,
      from_warehouse_name,
      to_warehouse_id,
      to_warehouse_name,
      transfer_no,
      status,
      dispatched_at,
      received_at,
      is_active,
      created_at,
      updated_at
     FROM stock_transfers
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapStockTransferRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted stock transfer by ID.
 */
async function getStockTransferById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      from_warehouse_id,
      from_warehouse_name,
      to_warehouse_id,
      to_warehouse_name,
      transfer_no,
      status,
      dispatched_at,
      received_at,
      is_active,
      created_at,
      updated_at
     FROM stock_transfers
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapStockTransferRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}, existing = null) {
  const fromWarehouseId = Number(payload.fromWarehouseId);
  const fromWarehouseName =
    typeof payload.fromWarehouseName === 'string' && payload.fromWarehouseName.trim()
      ? payload.fromWarehouseName.trim()
      : null;
  const toWarehouseId = Number(payload.toWarehouseId);
  const toWarehouseName =
    typeof payload.toWarehouseName === 'string' && payload.toWarehouseName.trim()
      ? payload.toWarehouseName.trim()
      : null;
  const transferNo = String(payload.transferNo || '').trim();
  const status = String(payload.status || 'requested').trim().toLowerCase();
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(fromWarehouseId) || fromWarehouseId <= 0) {
    const err = new Error('Valid fromWarehouseId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(toWarehouseId) || toWarehouseId <= 0) {
    const err = new Error('Valid toWarehouseId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (fromWarehouseId === toWarehouseId) {
    const err = new Error('Source and destination warehouses must be different.');
    err.statusCode = 400;
    throw err;
  }
  if (!transferNo || transferNo.length > 50) {
    const err = new Error('Transfer number is required (max 50 characters).');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_STATUSES.includes(status)) {
    const err = new Error('status must be one of: requested, dispatched, received.');
    err.statusCode = 400;
    throw err;
  }

  const nowSql = toMySqlDateTime(new Date());
  let dispatchedAt =
    payload.dispatchedAt !== undefined
      ? toMySqlDateTime(payload.dispatchedAt)
      : toMySqlDateTime(existing?.dispatchedAt);
  let receivedAt =
    payload.receivedAt !== undefined
      ? toMySqlDateTime(payload.receivedAt)
      : toMySqlDateTime(existing?.receivedAt);

  if (status === 'dispatched' && !dispatchedAt) {
    dispatchedAt = nowSql;
  }
  if (status === 'received') {
    if (!dispatchedAt) dispatchedAt = nowSql;
    if (!receivedAt) receivedAt = nowSql;
  }

  return {
    fromWarehouseId,
    fromWarehouseName,
    toWarehouseId,
    toWarehouseName,
    transferNo,
    status,
    dispatchedAt,
    receivedAt,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Transfer number already exists.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid warehouse ID (referenced warehouse not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new stock transfer (or restores a soft-deleted row with the same transfer_no).
 */
async function createStockTransfer(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM stock_transfers WHERE transfer_no = ? LIMIT 1',
    [data.transferNo]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE stock_transfers
           SET
            from_warehouse_id = ?,
            from_warehouse_name = ?,
            to_warehouse_id = ?,
            to_warehouse_name = ?,
            status = ?,
            dispatched_at = ?,
            received_at = ?,
            is_active = ?,
            is_deleted = 0
           WHERE id = ?`,
          [
            data.fromWarehouseId,
            data.fromWarehouseName,
            data.toWarehouseId,
            data.toWarehouseName,
            data.status,
            data.dispatchedAt,
            data.receivedAt,
            data.isActive,
            existing[0].id,
          ]
        );
        return getStockTransferById(existing[0].id);
      }
      const err = new Error('Transfer number already exists.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO stock_transfers (
        from_warehouse_id,
        from_warehouse_name,
        to_warehouse_id,
        to_warehouse_name,
        transfer_no,
        status,
        dispatched_at,
        received_at,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.fromWarehouseId,
        data.fromWarehouseName,
        data.toWarehouseId,
        data.toWarehouseName,
        data.transferNo,
        data.status,
        data.dispatchedAt,
        data.receivedAt,
        data.isActive,
      ]
    );
    return getStockTransferById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted stock transfer.
 */
async function updateStockTransfer(id, payload = {}) {
  const existing = await getStockTransferById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload, existing);

  const [dups] = await pool.query(
    'SELECT id FROM stock_transfers WHERE transfer_no = ? AND id <> ? LIMIT 1',
    [data.transferNo, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Transfer number already exists.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE stock_transfers
       SET
        from_warehouse_id = ?,
        from_warehouse_name = ?,
        to_warehouse_id = ?,
        to_warehouse_name = ?,
        transfer_no = ?,
        status = ?,
        dispatched_at = ?,
        received_at = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.fromWarehouseId,
        data.fromWarehouseName,
        data.toWarehouseId,
        data.toWarehouseName,
        data.transferNo,
        data.status,
        data.dispatchedAt,
        data.receivedAt,
        data.isActive,
        Number(id),
      ]
    );
    return getStockTransferById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a stock transfer by ID.
 */
async function deleteStockTransfer(id) {
  const [result] = await pool.query(
    'UPDATE stock_transfers SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_STATUSES,
  getStockTransfers,
  getStockTransferById,
  createStockTransfer,
  updateStockTransfer,
  deleteStockTransfer,
};
