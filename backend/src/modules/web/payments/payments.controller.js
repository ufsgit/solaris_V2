const paymentsService = require('../../shared/payments/payments.service');

async function getPayments(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const partyType = typeof req.query?.partyType === 'string' ? req.query.partyType : '';
    const paymentType = typeof req.query?.paymentType === 'string' ? req.query.paymentType : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const partyId = req.query?.partyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await paymentsService.getPayments({
      search,
      partyType,
      paymentType,
      isActive,
      companyId,
      partyId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching payments:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load payments.' });
  }
}

async function getPaymentById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid payment ID.' });
  }
  try {
    const item = await paymentsService.getPaymentById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Payment not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching payment:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load payment.' });
  }
}

async function createPayment(req, res) {
  try {
    const created = await paymentsService.createPayment(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Payment created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating payment:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create payment.',
    });
  }
}

async function updatePayment(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid payment ID.' });
  }
  try {
    const updated = await paymentsService.updatePayment(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Payment not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Payment updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating payment:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update payment.',
    });
  }
}

async function deletePayment(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid payment ID.' });
  }
  try {
    const deleted = await paymentsService.deletePayment(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Payment not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Payment deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting payment:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete payment.' });
  }
}

module.exports = {
  getPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
};
