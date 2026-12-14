const documentsService = require('../../shared/documents/documents.service');

async function getDocumentTypes(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const page = req.query?.page ? Math.max(1, Number(req.query.page)) : null;
    const limit = req.query?.limit ? Math.min(100, Math.max(1, Number(req.query.limit))) : null;
    const result = await documentsService.listDocumentTypes({ search, page, limit });
    if (page && limit) {
      return res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error('Error listing document types:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load document types.' });
  }
}

async function createDocumentType(req, res) {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const categoryId = req.body?.categoryId ? Number(req.body.categoryId) : null;
  const categoryName = typeof req.body?.categoryName === 'string' ? req.body.categoryName.trim() : '';
  if (!name) {
    return res.status(400).json({ success: false, message: 'Document type name is required.' });
  }
  try {
    const data = await documentsService.createDocumentType({ name, categoryId, categoryName });
    return res.status(201).json({ success: true, data });
  } catch (error) {
    console.error('Error creating document type:', error.message);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Document type name already exists.' });
    }
    return res.status(500).json({ success: false, message: 'Failed to create document type.' });
  }
}

async function updateDocumentType(req, res) {
  const id = Number(req.params.id);
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const categoryId = req.body?.categoryId ? Number(req.body.categoryId) : null;
  const categoryName = typeof req.body?.categoryName === 'string' ? req.body.categoryName.trim() : '';
  if (!Number.isInteger(id) || id <= 0 || !name) {
    return res.status(400).json({ success: false, message: 'Invalid document type ID or name.' });
  }
  try {
    const updated = await documentsService.updateDocumentType(id, { name, categoryId, categoryName });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Document type not found.' });
    }
    return res.status(200).json({ success: true, message: 'Document type updated.' });
  } catch (error) {
    console.error('Error updating document type:', error.message);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Document type name already exists.' });
    }
    return res.status(500).json({ success: false, message: 'Failed to update document type.' });
  }
}

async function deleteDocumentType(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid document type ID.' });
  }
  try {
    const deleted = await documentsService.deleteDocumentType(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document type not found.' });
    }
    return res.status(200).json({ success: true, message: 'Document type deleted.' });
  } catch (error) {
    console.error('Error deleting document type:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete document type.' });
  }
}

module.exports = {
  getDocumentTypes,
  createDocumentType,
  updateDocumentType,
  deleteDocumentType,
};
