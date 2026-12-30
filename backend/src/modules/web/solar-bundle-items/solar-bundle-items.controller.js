const bundleItemsService = require('../../shared/solar-bundle-items/solar-bundle-items.service');

async function getSolarBundleItems(req, res) {
  try {
    const bundleId = req.query?.bundleId ?? null;
    const itemId = req.query?.itemId ?? null;
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await bundleItemsService.getSolarBundleItems({
      bundleId,
      itemId,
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
    console.error('Error fetching solar bundle items:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load solar bundle items.' });
  }
}

async function getSolarBundleItemById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid bundle item ID.' });
  }
  try {
    const item = await bundleItemsService.getSolarBundleItemById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Solar bundle item not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching solar bundle item:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load solar bundle item.' });
  }
}

async function createSolarBundleItem(req, res) {
  try {
    const created = await bundleItemsService.createSolarBundleItem(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Solar bundle item created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating solar bundle item:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create solar bundle item.',
    });
  }
}

async function updateSolarBundleItem(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid bundle item ID.' });
  }
  try {
    const updated = await bundleItemsService.updateSolarBundleItem(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Solar bundle item not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Solar bundle item updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating solar bundle item:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update solar bundle item.',
    });
  }
}

async function deleteSolarBundleItem(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid bundle item ID.' });
  }
  try {
    const deleted = await bundleItemsService.deleteSolarBundleItem(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Solar bundle item not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Solar bundle item deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting solar bundle item:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to delete solar bundle item.' });
  }
}

module.exports = {
  getSolarBundleItems,
  getSolarBundleItemById,
  createSolarBundleItem,
  updateSolarBundleItem,
  deleteSolarBundleItem,
};
