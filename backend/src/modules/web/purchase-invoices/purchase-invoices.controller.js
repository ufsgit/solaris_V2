const purchaseInvoicesService = require('../../shared/purchase-invoices/purchase-invoices.service');

async function getPurchaseInvoices(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : '';
    const companyId = req.query?.companyId ?? null;
    const supplierId = req.query?.supplierId ?? null;
    const grnId = req.query?.grnId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await purchaseInvoicesService.getPurchaseInvoices({
      search,
      status,
      companyId,
      supplierId,
      grnId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching purchase invoices:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load purchase invoices.' });
  }
}

async function getPurchaseInvoiceById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase invoice ID.' });
  }
  try {
    const item = await purchaseInvoicesService.getPurchaseInvoiceById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Purchase invoice not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching purchase invoice:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load purchase invoice.' });
  }
}

async function createPurchaseInvoice(req, res) {
  try {
    const created = await purchaseInvoicesService.createPurchaseInvoice(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Purchase invoice "${created.invoiceNo}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating purchase invoice:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create purchase invoice.',
    });
  }
}

async function updatePurchaseInvoice(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase invoice ID.' });
  }
  try {
    const updated = await purchaseInvoicesService.updatePurchaseInvoice(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Purchase invoice not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Purchase invoice "${updated.invoiceNo}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating purchase invoice:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update purchase invoice.',
    });
  }
}

async function deletePurchaseInvoice(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid purchase invoice ID.' });
  }
  try {
    const deleted = await purchaseInvoicesService.deletePurchaseInvoice(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Purchase invoice not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Purchase invoice deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting purchase invoice:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete purchase invoice.' });
  }
}

module.exports = {
  getPurchaseInvoices,
  getPurchaseInvoiceById,
  createPurchaseInvoice,
  updatePurchaseInvoice,
  deletePurchaseInvoice,
};
