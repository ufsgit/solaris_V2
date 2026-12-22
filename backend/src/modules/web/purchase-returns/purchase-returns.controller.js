const purchaseReturnsService = require('../../shared/purchase-returns/purchase-returns.service');

async function getPurchaseReturns(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const companyId = req.query?.companyId ?? null;
    const purchaseInvoiceId = req.query?.purchaseInvoiceId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await purchaseReturnsService.getPurchaseReturns({
      search,
      companyId,
      purchaseInvoiceId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching purchase returns:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load purchase returns.' });
  }
}

async function getPurchaseReturnById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase return ID.' });
  }
  try {
    const item = await purchaseReturnsService.getPurchaseReturnById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Purchase return not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching purchase return:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load purchase return.' });
  }
}

async function createPurchaseReturn(req, res) {
  try {
    const created = await purchaseReturnsService.createPurchaseReturn(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Purchase return "${created.debitNoteNo}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating purchase return:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create purchase return.',
    });
  }
}

async function updatePurchaseReturn(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase return ID.' });
  }
  try {
    const updated = await purchaseReturnsService.updatePurchaseReturn(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Purchase return not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Purchase return "${updated.debitNoteNo}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating purchase return:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update purchase return.',
    });
  }
}

async function deletePurchaseReturn(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase return ID.' });
  }
  try {
    const deleted = await purchaseReturnsService.deletePurchaseReturn(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Purchase return not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Purchase return deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting purchase return:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete purchase return.' });
  }
}

module.exports = {
  getPurchaseReturns,
  getPurchaseReturnById,
  createPurchaseReturn,
  updatePurchaseReturn,
  deletePurchaseReturn,
};
