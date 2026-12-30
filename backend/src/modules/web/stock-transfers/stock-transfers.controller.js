const stockTransfersService = require('../../shared/stock-transfers/stock-transfers.service');

async function getStockTransfers(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : '';
    const fromWarehouseId = req.query?.fromWarehouseId ?? null;
    const toWarehouseId = req.query?.toWarehouseId ?? null;
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await stockTransfersService.getStockTransfers({
      search,
      status,
      fromWarehouseId,
      toWarehouseId,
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
    console.error('Error fetching stock transfers:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load stock transfers.' });
  }
}

async function getStockTransferById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid stock transfer ID.' });
  }
  try {
    const item = await stockTransfersService.getStockTransferById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Stock transfer not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching stock transfer:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load stock transfer.' });
  }
}

async function createStockTransfer(req, res) {
  try {
    const created = await stockTransfersService.createStockTransfer(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Stock transfer "${created.transferNo}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating stock transfer:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create stock transfer.',
    });
  }
}

async function updateStockTransfer(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid stock transfer ID.' });
  }
  try {
    const updated = await stockTransfersService.updateStockTransfer(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Stock transfer not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Stock transfer "${updated.transferNo}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating stock transfer:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update stock transfer.',
    });
  }
}

async function deleteStockTransfer(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid stock transfer ID.' });
  }
  try {
    const deleted = await stockTransfersService.deleteStockTransfer(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Stock transfer not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Stock transfer deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting stock transfer:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete stock transfer.' });
  }
}

module.exports = {
  getStockTransfers,
  getStockTransferById,
  createStockTransfer,
  updateStockTransfer,
  deleteStockTransfer,
};
