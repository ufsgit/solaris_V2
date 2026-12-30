const itemMediaService = require('../../shared/item-media/item-media.service');

async function getItemMedia(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const mediaType = typeof req.query?.mediaType === 'string' ? req.query.mediaType : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const itemId = req.query?.itemId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await itemMediaService.getItemMedia({
      search,
      mediaType,
      isActive,
      itemId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching item media:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load item media.' });
  }
}

async function getItemMediaById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid item media ID.' });
  }
  try {
    const item = await itemMediaService.getItemMediaById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item media not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching item media:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load item media.' });
  }
}

async function createItemMedia(req, res) {
  try {
    const created = await itemMediaService.createItemMedia(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Item media added successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating item media:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create item media.',
    });
  }
}

async function updateItemMedia(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid item media ID.' });
  }
  try {
    const updated = await itemMediaService.updateItemMedia(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Item media not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Item media updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating item media:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update item media.',
    });
  }
}

async function deleteItemMedia(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid item media ID.' });
  }
  try {
    const deleted = await itemMediaService.deleteItemMedia(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Item media not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Item media deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting item media:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete item media.' });
  }
}

module.exports = {
  getItemMedia,
  getItemMediaById,
  createItemMedia,
  updateItemMedia,
  deleteItemMedia,
};
