const bomHeadersService = require('../../shared/bom-headers/bom-headers.service');

async function getBomHeaders(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const finishedItemId = req.query?.finishedItemId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await bomHeadersService.getBomHeaders({
      search,
      isActive,
      companyId,
      finishedItemId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching BOM headers:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load BOM headers.' });
  }
}

async function getBomHeaderById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid BOM header ID.' });
  }
  try {
    const item = await bomHeadersService.getBomHeaderById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'BOM header not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching BOM header:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load BOM header.' });
  }
}

async function createBomHeader(req, res) {
  try {
    const created = await bomHeadersService.createBomHeader(req.body || {});
    return res.status(201).json({
      success: true,
      message: `BOM "${created.bomName}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating BOM header:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create BOM header.',
    });
  }
}

async function updateBomHeader(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid BOM header ID.' });
  }
  try {
    const updated = await bomHeadersService.updateBomHeader(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'BOM header not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `BOM "${updated.bomName}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating BOM header:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update BOM header.',
    });
  }
}

async function deleteBomHeader(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid BOM header ID.' });
  }
  try {
    const deleted = await bomHeadersService.deleteBomHeader(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'BOM header not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'BOM header deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting BOM header:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete BOM header.' });
  }
}

module.exports = {
  getBomHeaders,
  getBomHeaderById,
  createBomHeader,
  updateBomHeader,
  deleteBomHeader,
};
