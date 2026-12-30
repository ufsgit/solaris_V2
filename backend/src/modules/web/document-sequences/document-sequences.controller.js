const documentSequencesService = require('../../shared/document-sequences/document-sequences.service');

async function getDocumentSequences(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await documentSequencesService.getDocumentSequences({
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
    console.error('Error fetching document sequences:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load document sequences.' });
  }
}

async function getDocumentSequenceById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid document sequence ID.' });
  }
  try {
    const item = await documentSequencesService.getDocumentSequenceById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Document sequence not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching document sequence:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load document sequence.' });
  }
}

async function createDocumentSequence(req, res) {
  try {
    const created = await documentSequencesService.createDocumentSequence(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Document sequence created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating document sequence:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create document sequence.',
    });
  }
}

async function updateDocumentSequence(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid document sequence ID.' });
  }
  try {
    const updated = await documentSequencesService.updateDocumentSequence(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Document sequence not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Document sequence updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating document sequence:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update document sequence.',
    });
  }
}

async function deleteDocumentSequence(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid document sequence ID.' });
  }
  try {
    const deleted = await documentSequencesService.deleteDocumentSequence(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Document sequence not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Document sequence deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting document sequence:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete document sequence.' });
  }
}

module.exports = {
  getDocumentSequences,
  getDocumentSequenceById,
  createDocumentSequence,
  updateDocumentSequence,
  deleteDocumentSequence,
};
