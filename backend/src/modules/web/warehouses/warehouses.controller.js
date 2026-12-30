const warehousesService = require('../../shared/warehouses/warehouses.service');

async function getWarehouses(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await warehousesService.getWarehouses({
      search,
      isActive,
      companyId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching warehouses:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load warehouses.' });
  }
}

async function getWarehouseById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid warehouse ID.' });
  }
  try {
    const item = await warehousesService.getWarehouseById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Warehouse not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching warehouse:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load warehouse.' });
  }
}

async function createWarehouse(req, res) {
  try {
    const created = await warehousesService.createWarehouse(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Warehouse "${created.name}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating warehouse:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create warehouse.',
    });
  }
}

async function updateWarehouse(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid warehouse ID.' });
  }
  try {
    const updated = await warehousesService.updateWarehouse(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Warehouse not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Warehouse "${updated.name}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating warehouse:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update warehouse.',
    });
  }
}

async function deleteWarehouse(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid warehouse ID.' });
  }
  try {
    const deleted = await warehousesService.deleteWarehouse(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Warehouse not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Warehouse deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting warehouse:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete warehouse.' });
  }
}

module.exports = {
  getWarehouses,
  getWarehouseById,
  createWarehouse,
  updateWarehouse,
  deleteWarehouse,
};
