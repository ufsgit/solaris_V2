const suppliersService = require('../../shared/suppliers/suppliers.service');

async function getSuppliers(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await suppliersService.getSuppliers({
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
    console.error('Error fetching suppliers:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load suppliers.' });
  }
}

async function getSupplierById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid supplier ID.' });
  }
  try {
    const item = await suppliersService.getSupplierById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching supplier:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load supplier.' });
  }
}

async function createSupplier(req, res) {
  try {
    const created = await suppliersService.createSupplier(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Supplier "${created.name}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating supplier:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create supplier.',
    });
  }
}

async function updateSupplier(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid supplier ID.' });
  }
  try {
    const updated = await suppliersService.updateSupplier(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Supplier "${updated.name}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating supplier:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update supplier.',
    });
  }
}

async function deleteSupplier(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid supplier ID.' });
  }
  try {
    const deleted = await suppliersService.deleteSupplier(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Supplier not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Supplier deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting supplier:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete supplier.' });
  }
}

module.exports = {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
};
