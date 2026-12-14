const documentCategoryService = require('../../shared/document-category/document-category.service');

async function getCategories(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const data = await documentCategoryService.listCategories({ search });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error listing document categories:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load document categories.' });
  }
}

async function createCategory(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    return res.status(400).json({ success: false, message: 'Document category name is required.' });
  }
  try {
    const data = await documentCategoryService.createCategory({ name });
    return res.status(201).json({ success: true, data });
  } catch (error) {
    console.error('Error creating document category:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create document category.' });
  }
}

async function updateCategory(req, res) {
  const id = Number(req.params.id);
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!Number.isInteger(id) || id <= 0 || !name) {
    return res.status(400).json({ success: false, message: 'Invalid document category ID or name.' });
  }
  try {
    const updated = await documentCategoryService.updateCategory(id, { name });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Document category not found.' });
    }
    return res.status(200).json({ success: true, message: 'Document category updated.' });
  } catch (error) {
    console.error('Error updating document category:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update document category.' });
  }
}

async function deleteCategory(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid document category ID.' });
  }
  try {
    const deleted = await documentCategoryService.deleteCategory(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document category not found.' });
    }
    return res.status(200).json({ success: true, message: 'Document category deleted.' });
  } catch (error) {
    console.error('Error deleting document category:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete document category.' });
  }
}

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
