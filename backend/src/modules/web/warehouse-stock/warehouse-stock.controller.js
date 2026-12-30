const warehouseStockService = require('../../shared/warehouse-stock/warehouse-stock.service');

async function getWarehouseStocks(req, res) {
  try {
    const warehouseId = req.query?.warehouseId ?? null;
    const itemId = req.query?.itemId ?? null;
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await warehouseStockService.getWarehouseStocks({
      warehouseId,
      itemId,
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
    console.error('Error fetching warehouse stock:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load warehouse stock.' });
  }
}

async function getWarehouseStockById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid warehouse stock ID.' });
  }
  try {
    const item = await warehouseStockService.getWarehouseStockById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Warehouse stock not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching warehouse stock:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load warehouse stock.' });
  }
}

async function createWarehouseStock(req, res) {
  try {
    const created = await warehouseStockService.createWarehouseStock(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Warehouse stock created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating warehouse stock:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create warehouse stock.',
    });
  }
}

async function updateWarehouseStock(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid warehouse stock ID.' });
  }
  try {
    const updated = await warehouseStockService.updateWarehouseStock(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Warehouse stock not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Warehouse stock updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating warehouse stock:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update warehouse stock.',
    });
  }
}

async function deleteWarehouseStock(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid warehouse stock ID.' });
  }
  try {
    const deleted = await warehouseStockService.deleteWarehouseStock(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Warehouse stock not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Warehouse stock deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting warehouse stock:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete warehouse stock.' });
  }
}

module.exports = {
  getWarehouseStocks,
  getWarehouseStockById,
  createWarehouseStock,
  updateWarehouseStock,
  deleteWarehouseStock,
};
