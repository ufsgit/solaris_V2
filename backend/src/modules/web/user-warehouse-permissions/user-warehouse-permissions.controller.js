const permissionsService = require('../../shared/user-warehouse-permissions/user-warehouse-permissions.service');

async function getUserWarehousePermissions(req, res) {
  try {
    const userId = req.query?.userId ?? null;
    const warehouseId = req.query?.warehouseId ?? null;
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await permissionsService.getUserWarehousePermissions({
      userId,
      warehouseId,
      isActive,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching user warehouse permissions:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load user warehouse permissions.' });
  }
}

async function getUserWarehousePermissionById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid permission ID.' });
  }
  try {
    const item = await permissionsService.getUserWarehousePermissionById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Permission not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching user warehouse permission:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load user warehouse permission.' });
  }
}

async function createUserWarehousePermission(req, res) {
  try {
    const created = await permissionsService.createUserWarehousePermission(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'User warehouse permission created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating user warehouse permission:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create user warehouse permission.',
    });
  }
}

async function updateUserWarehousePermission(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid permission ID.' });
  }
  try {
    const updated = await permissionsService.updateUserWarehousePermission(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Permission not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'User warehouse permission updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating user warehouse permission:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update user warehouse permission.',
    });
  }
}

async function deleteUserWarehousePermission(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid permission ID.' });
  }
  try {
    const deleted = await permissionsService.deleteUserWarehousePermission(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Permission not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'User warehouse permission deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting user warehouse permission:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to delete user warehouse permission.' });
  }
}

module.exports = {
  getUserWarehousePermissions,
  getUserWarehousePermissionById,
  createUserWarehousePermission,
  updateUserWarehousePermission,
  deleteUserWarehousePermission,
};
