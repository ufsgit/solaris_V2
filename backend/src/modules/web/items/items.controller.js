const itemsService = require('../../shared/items/items.service');

function validateItemPayload(body) {
  const companyId = Number(body?.companyId);
  if (!Number.isInteger(companyId) || companyId <= 0) {
    return 'Company is required.';
  }

  const sku = typeof body?.sku === 'string' ? body.sku.trim() : '';
  if (!sku) {
    return 'SKU is required.';
  }
  if (sku.length > 100) {
    return 'SKU must be 100 characters or fewer.';
  }

  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name) {
    return 'Item name is required.';
  }
  if (name.length > 255) {
    return 'Item name must be 255 characters or fewer.';
  }

  const unit = typeof body?.unit === 'string' ? body.unit.trim() : '';
  if (!unit) {
    return 'Unit is required.';
  }
  if (unit.length > 50) {
    return 'Unit must be 50 characters or fewer.';
  }

  const hsnCode = typeof body?.hsnCode === 'string' ? body.hsnCode.trim() : '';
  if (hsnCode.length > 20) {
    return 'HSN code must be 20 characters or fewer.';
  }

  const gstRate = Number(body?.gstRate ?? 0);
  if (!Number.isFinite(gstRate) || gstRate < 0 || gstRate > 100) {
    return 'GST rate must be between 0 and 100.';
  }

  const purchasePrice = Number(body?.purchasePrice ?? 0);
  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
    return 'Purchase price must be a non-negative number.';
  }

  const sellingPrice = Number(body?.sellingPrice ?? 0);
  if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
    return 'Selling price must be a non-negative number.';
  }

  return null;
}

async function getItems(req, res) {
  try {
    const items = await itemsService.listItems({
      companyId: req.query.companyId,
    });
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error('Error listing items:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load items.',
    });
  }
}

async function getCompanies(req, res) {
  try {
    const companies = await itemsService.listCompanies();
    return res.status(200).json({ success: true, data: companies });
  } catch (error) {
    console.error('Error listing companies for items:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load companies.',
    });
  }
}

async function getItemById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid item ID.',
    });
  }

  try {
    const item = await itemsService.getItemById(id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found.',
      });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error loading item:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load item details.',
    });
  }
}

async function createItem(req, res) {
  const validationError = validateItemPayload(req.body);
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const item = await itemsService.createItem(req.body);
    return res.status(201).json({
      success: true,
      message: `${item.name} added successfully.`,
      data: item,
    });
  } catch (error) {
    console.error('Error creating item:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to create item.',
    });
  }
}

async function updateItem(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid item ID.',
    });
  }

  const validationError = validateItemPayload(req.body);
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const item = await itemsService.updateItem(id, req.body);
    return res.status(200).json({
      success: true,
      message: `${item.name} updated successfully.`,
      data: item,
    });
  } catch (error) {
    console.error('Error updating item:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to update item.',
    });
  }
}

async function updateItemStatus(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid item ID.',
    });
  }

  const isActive = Boolean(req.body?.isActive);
  try {
    const item = await itemsService.updateItemStatus(id, isActive);
    return res.status(200).json({
      success: true,
      message: `${item.name} ${isActive ? 'activated' : 'deactivated'} successfully.`,
      data: item,
    });
  } catch (error) {
    console.error('Error updating item status:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to update item status.',
    });
  }
}

async function deleteItem(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid item ID.',
    });
  }

  try {
    await itemsService.deleteItem(id);
    return res.status(200).json({
      success: true,
      message: 'Item deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting item:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to delete item.',
    });
  }
}

module.exports = {
  getItems,
  getCompanies,
  getItemById,
  createItem,
  updateItem,
  updateItemStatus,
  deleteItem,
};
