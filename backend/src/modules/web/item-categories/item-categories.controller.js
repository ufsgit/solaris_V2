const itemCategoriesService = require('../../shared/item-categories/item-categories.service');

async function getItemCategories(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await itemCategoriesService.getItemCategories({
      search,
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
    console.error('Error fetching item categories:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load item categories.' });
  }
}

async function createItemCategory(req, res) {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: 'Item category name is required.' });
    }

    const created = await itemCategoriesService.createItemCategory({
      name,
      companyId: req.body?.companyId ?? req.user?.companyId ?? null,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating item category:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create item category.',
    });
  }
}

async function updateItemCategory(req, res) {
  try {
    const id = Number(req.params?.id);
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!Number.isInteger(id) || id <= 0 || !name) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid item category data.' });
    }

    const updated = await itemCategoriesService.updateItemCategory(id, {
      name,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: 'Item category not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating item category:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update item category.',
    });
  }
}

async function deleteItemCategory(req, res) {
  try {
    const id = Number(req.params?.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid item category ID.' });
    }

    const deleted = await itemCategoriesService.deleteItemCategory(id);
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: 'Item category not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting item category:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to delete item category.' });
  }
}

module.exports = {
  getItemCategories,
  createItemCategory,
  updateItemCategory,
  deleteItemCategory,
};
