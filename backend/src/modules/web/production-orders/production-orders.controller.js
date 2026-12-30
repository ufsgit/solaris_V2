const productionOrdersService = require('../../shared/production-orders/production-orders.service');

async function getProductionOrders(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const warehouseId = req.query?.warehouseId ?? null;
    const bomId = req.query?.bomId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await productionOrdersService.getProductionOrders({
      search,
      status,
      isActive,
      companyId,
      warehouseId,
      bomId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching production orders:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load production orders.' });
  }
}

async function getProductionOrderById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid production order ID.' });
  }
  try {
    const item = await productionOrdersService.getProductionOrderById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Production order not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching production order:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load production order.' });
  }
}

async function createProductionOrder(req, res) {
  try {
    const created = await productionOrdersService.createProductionOrder(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Production order "${created.orderNo}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating production order:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create production order.',
    });
  }
}

async function updateProductionOrder(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid production order ID.' });
  }
  try {
    const updated = await productionOrdersService.updateProductionOrder(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Production order not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Production order "${updated.orderNo}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating production order:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update production order.',
    });
  }
}

async function deleteProductionOrder(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid production order ID.' });
  }
  try {
    const deleted = await productionOrdersService.deleteProductionOrder(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Production order not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Production order deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting production order:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete production order.' });
  }
}

module.exports = {
  getProductionOrders,
  getProductionOrderById,
  createProductionOrder,
  updateProductionOrder,
  deleteProductionOrder,
};
