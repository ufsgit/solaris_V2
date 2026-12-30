const customersService = require('../../shared/customers/customers.service');

async function getCustomers(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const leadId = req.query?.leadId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await customersService.getCustomers({
      search,
      isActive,
      companyId,
      leadId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching customers:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load customers.' });
  }
}

async function getCustomerById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
  }
  try {
    const item = await customersService.getCustomerById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching customer:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load customer.' });
  }
}

async function createCustomer(req, res) {
  try {
    const created = await customersService.createCustomer(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Customer "${created.name}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating customer:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create customer.',
    });
  }
}

async function updateCustomer(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
  }
  try {
    const updated = await customersService.updateCustomer(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Customer "${updated.name}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating customer:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update customer.',
    });
  }
}

async function deleteCustomer(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
  }
  try {
    const deleted = await customersService.deleteCustomer(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Customer deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting customer:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete customer.' });
  }
}

module.exports = {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
};
