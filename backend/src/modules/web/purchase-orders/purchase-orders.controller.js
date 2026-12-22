const purchaseOrdersService = require('../../shared/purchase-orders/purchase-orders.service');

async function getPurchaseOrders(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : '';
    const companyId = req.query?.companyId ?? null;
    const warehouseId = req.query?.warehouseId ?? null;
    const supplierId = req.query?.supplierId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await purchaseOrdersService.getPurchaseOrders({
      search,
      status,
      companyId,
      warehouseId,
      supplierId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching purchase orders:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load purchase orders.' });
  }
}

async function getPurchaseOrderById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase order ID.' });
  }
  try {
    const item = await purchaseOrdersService.getPurchaseOrderById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Purchase order not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching purchase order:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load purchase order.' });
  }
}

async function createPurchaseOrder(req, res) {
  try {
    const created = await purchaseOrdersService.createPurchaseOrder(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Purchase order "${created.poNumber}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating purchase order:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create purchase order.',
    });
  }
}

async function updatePurchaseOrder(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase order ID.' });
  }
  try {
    const updated = await purchaseOrdersService.updatePurchaseOrder(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Purchase order not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Purchase order "${updated.poNumber}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating purchase order:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update purchase order.',
    });
  }
}

async function deletePurchaseOrder(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase order ID.' });
  }
  try {
    const deleted = await purchaseOrdersService.deletePurchaseOrder(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Purchase order not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Purchase order deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting purchase order:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete purchase order.' });
  }
}

module.exports = {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  updatePurchaseOrder,
  deletePurchaseOrder,
};
