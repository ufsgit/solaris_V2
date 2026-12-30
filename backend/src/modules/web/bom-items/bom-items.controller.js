const bomItemsService = require('../../shared/bom-items/bom-items.service');

async function getBomItems(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const bomId = req.query?.bomId ?? null;
    const rawItemId = req.query?.rawItemId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await bomItemsService.getBomItems({
      search,
      isActive,
      bomId,
      rawItemId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching BOM items:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load BOM items.' });
  }
}

async function getBomItemById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid BOM item ID.' });
  }
  try {
    const item = await bomItemsService.getBomItemById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'BOM item not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching BOM item:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load BOM item.' });
  }
}

async function createBomItem(req, res) {
  try {
    const created = await bomItemsService.createBomItem(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'BOM item created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating BOM item:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create BOM item.',
    });
  }
}

async function updateBomItem(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid BOM item ID.' });
  }
  try {
    const updated = await bomItemsService.updateBomItem(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'BOM item not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'BOM item updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating BOM item:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update BOM item.',
    });
  }
}

async function deleteBomItem(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid BOM item ID.' });
  }
  try {
    const deleted = await bomItemsService.deleteBomItem(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'BOM item not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'BOM item deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting BOM item:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete BOM item.' });
  }
}

module.exports = {
  getBomItems,
  getBomItemById,
  createBomItem,
  updateBomItem,
  deleteBomItem,
};
