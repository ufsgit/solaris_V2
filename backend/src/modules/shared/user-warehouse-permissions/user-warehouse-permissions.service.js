const { pool } = require('../../../../db');

function mapPermissionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: Number(row.user_id),
    userName: row.user_name || '',
    warehouseId: Number(row.warehouse_id),
    warehouseName: row.warehouse_name || '',
    canView: Boolean(row.can_view),
    canEdit: Boolean(row.can_edit),
    canApprove: Boolean(row.can_approve),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted user warehouse permissions with optional filters and pagination.
 */
async function getUserWarehousePermissions({
  userId = null,
  warehouseId = null,
  isActive = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (userId !== null && userId !== undefined && userId !== '') {
    conditions.push('user_id = ?');
    params.push(Number(userId));
  }

  if (warehouseId !== null && warehouseId !== undefined && warehouseId !== '') {
    conditions.push('warehouse_id = ?');
    params.push(Number(warehouseId));
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM user_warehouse_permissions ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      id,
      user_id,
      user_name,
      warehouse_id,
      warehouse_name,
      can_view,
      can_edit,
      can_approve,
      is_active,
      created_at,
      updated_at
     FROM user_warehouse_permissions
     ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: (rows || []).map(mapPermissionRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted user warehouse permission by ID.
 */
async function getUserWarehousePermissionById(id) {
  const [rows] = await pool.query(
    `SELECT
      id,
      user_id,
      user_name,
      warehouse_id,
      warehouse_name,
      can_view,
      can_edit,
      can_approve,
      is_active,
      created_at,
      updated_at
     FROM user_warehouse_permissions
     WHERE id = ? AND is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapPermissionRow(rows[0]) : null;
}

function normalizeAndValidatePayload(payload = {}) {
  const userId = Number(payload.userId);
  const userName =
    typeof payload.userName === 'string' && payload.userName.trim()
      ? payload.userName.trim()
      : null;
  const warehouseId = Number(payload.warehouseId);
  const warehouseName =
    typeof payload.warehouseName === 'string' && payload.warehouseName.trim()
      ? payload.warehouseName.trim()
      : null;
  const canView = payload.canView ? 1 : 0;
  const canEdit = payload.canEdit ? 1 : 0;
  const canApprove = payload.canApprove ? 1 : 0;
  const isActive = payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1;

  if (!Number.isInteger(userId) || userId <= 0) {
    const err = new Error('Valid userId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(warehouseId) || warehouseId <= 0) {
    const err = new Error('Valid warehouseId is required.');
    err.statusCode = 400;
    throw err;
  }

  return {
    userId,
    userName,
    warehouseId,
    warehouseName,
    canView,
    canEdit,
    canApprove,
    isActive,
  };
}

function wrapDbError(error) {
  if (error?.code === 'ER_DUP_ENTRY' || error?.errno === 1062) {
    const err = new Error('Permission already exists for this user and warehouse.');
    err.statusCode = 409;
    return err;
  }
  if (error?.code === 'ER_NO_REFERENCED_ROW_2' || error?.errno === 1452) {
    const err = new Error('Invalid userId or warehouseId (referenced record not found).');
    err.statusCode = 400;
    return err;
  }
  return error;
}

/**
 * Creates a new user warehouse permission (or restores a soft-deleted row with same user_id + warehouse_id).
 */
async function createUserWarehousePermission(payload = {}) {
  const data = normalizeAndValidatePayload(payload);

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM user_warehouse_permissions WHERE user_id = ? AND warehouse_id = ? LIMIT 1',
    [data.userId, data.warehouseId]
  );

  try {
    if (existing.length > 0) {
      if (Number(existing[0].is_deleted) === 1) {
        await pool.query(
          `UPDATE user_warehouse_permissions
           SET user_name = ?, warehouse_name = ?, can_view = ?, can_edit = ?, can_approve = ?, is_active = ?, is_deleted = 0
           WHERE id = ?`,
          [data.userName, data.warehouseName, data.canView, data.canEdit, data.canApprove, data.isActive, existing[0].id]
        );
        return getUserWarehousePermissionById(existing[0].id);
      }
      const err = new Error('Permission already exists for this user and warehouse.');
      err.statusCode = 409;
      throw err;
    }

    const [result] = await pool.query(
      `INSERT INTO user_warehouse_permissions (
        user_id,
        user_name,
        warehouse_id,
        warehouse_name,
        can_view,
        can_edit,
        can_approve,
        is_active,
        is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        data.userId,
        data.userName,
        data.warehouseId,
        data.warehouseName,
        data.canView,
        data.canEdit,
        data.canApprove,
        data.isActive,
      ]
    );
    return getUserWarehousePermissionById(result.insertId);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Updates an existing non-deleted user warehouse permission.
 */
async function updateUserWarehousePermission(id, payload = {}) {
  const existing = await getUserWarehousePermissionById(id);
  if (!existing) return null;

  const data = normalizeAndValidatePayload(payload);

  const [dups] = await pool.query(
    'SELECT id FROM user_warehouse_permissions WHERE user_id = ? AND warehouse_id = ? AND id <> ? LIMIT 1',
    [data.userId, data.warehouseId, Number(id)]
  );
  if (dups.length > 0) {
    const err = new Error('Permission already exists for this user and warehouse.');
    err.statusCode = 409;
    throw err;
  }

  try {
    await pool.query(
      `UPDATE user_warehouse_permissions
       SET
        user_id = ?,
        user_name = ?,
        warehouse_id = ?,
        warehouse_name = ?,
        can_view = ?,
        can_edit = ?,
        can_approve = ?,
        is_active = ?
       WHERE id = ? AND is_deleted = 0`,
      [
        data.userId,
        data.userName,
        data.warehouseId,
        data.warehouseName,
        data.canView,
        data.canEdit,
        data.canApprove,
        data.isActive,
        Number(id),
      ]
    );
    return getUserWarehousePermissionById(id);
  } catch (error) {
    throw wrapDbError(error);
  }
}

/**
 * Soft-deletes a user warehouse permission by ID.
 */
async function deleteUserWarehousePermission(id) {
  const [result] = await pool.query(
    'UPDATE user_warehouse_permissions SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getUserWarehousePermissions,
  getUserWarehousePermissionById,
  createUserWarehousePermission,
  updateUserWarehousePermission,
  deleteUserWarehousePermission,
};
