const bundlesService = require('../../shared/solar-plant-bundles/solar-plant-bundles.service');

async function getSolarPlantBundles(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await bundlesService.getSolarPlantBundles({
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
    console.error('Error fetching solar plant bundles:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load solar plant bundles.' });
  }
}

async function getSolarPlantBundleById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid bundle ID.' });
  }
  try {
    const item = await bundlesService.getSolarPlantBundleById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Solar plant bundle not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching solar plant bundle:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load solar plant bundle.' });
  }
}

async function createSolarPlantBundle(req, res) {
  try {
    const created = await bundlesService.createSolarPlantBundle(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Bundle "${created.bundleName}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating solar plant bundle:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create solar plant bundle.',
    });
  }
}

async function updateSolarPlantBundle(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid bundle ID.' });
  }
  try {
    const updated = await bundlesService.updateSolarPlantBundle(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Solar plant bundle not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Bundle "${updated.bundleName}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating solar plant bundle:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update solar plant bundle.',
    });
  }
}

async function deleteSolarPlantBundle(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid bundle ID.' });
  }
  try {
    const deleted = await bundlesService.deleteSolarPlantBundle(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Solar plant bundle not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Solar plant bundle deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting solar plant bundle:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to delete solar plant bundle.' });
  }
}

module.exports = {
  getSolarPlantBundles,
  getSolarPlantBundleById,
  createSolarPlantBundle,
  updateSolarPlantBundle,
  deleteSolarPlantBundle,
};
