const sourceService = require('../../shared/source/source.service');

async function getSources(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await sourceService.getSources({ search, isActive, page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching lead sources:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load sources.' });
  }
}

async function createSource(req, res) {
  try {
    const sourceName =
      typeof req.body?.sourceName === 'string' ? req.body.sourceName.trim() : '';
    if (!sourceName) {
      return res.status(400).json({ success: false, message: 'Source name is required.' });
    }

    const created = await sourceService.createSource({
      sourceName,
      sortOrder: req.body?.sortOrder ?? 0,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating lead source:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create source.',
    });
  }
}

async function updateSource(req, res) {
  try {
    const sourceId = Number(req.params?.sourceId);
    const sourceName =
      typeof req.body?.sourceName === 'string' ? req.body.sourceName.trim() : '';

    if (!sourceId || !sourceName) {
      return res.status(400).json({ success: false, message: 'Invalid source data.' });
    }

    const updated = await sourceService.updateSource(sourceId, {
      sourceName,
      sortOrder: req.body?.sortOrder ?? 0,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Source not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating lead source:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update source.',
    });
  }
}

async function deleteSource(req, res) {
  try {
    const sourceId = Number(req.params?.sourceId);
    if (!sourceId) {
      return res.status(400).json({ success: false, message: 'Invalid source ID.' });
    }

    const deleted = await sourceService.deleteSource(sourceId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Source not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting lead source:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete source.' });
  }
}

module.exports = {
  getSources,
  createSource,
  updateSource,
  deleteSource,
};
