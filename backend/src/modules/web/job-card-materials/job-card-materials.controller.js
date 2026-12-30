const jobCardMaterialsService = require('../../shared/job-card-materials/job-card-materials.service');

async function getJobCardMaterials(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const jobCardId = req.query?.jobCardId ?? null;
    const itemId = req.query?.itemId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await jobCardMaterialsService.getJobCardMaterials({
      search,
      isActive,
      jobCardId,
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
    console.error('Error fetching job card materials:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load job card materials.' });
  }
}

async function getJobCardMaterialById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card material ID.' });
  }
  try {
    const item = await jobCardMaterialsService.getJobCardMaterialById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Job card material not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching job card material:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load job card material.' });
  }
}

async function createJobCardMaterial(req, res) {
  try {
    const created = await jobCardMaterialsService.createJobCardMaterial(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Job card material added successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating job card material:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create job card material.',
    });
  }
}

async function updateJobCardMaterial(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card material ID.' });
  }
  try {
    const updated = await jobCardMaterialsService.updateJobCardMaterial(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Job card material not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Job card material updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating job card material:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update job card material.',
    });
  }
}

async function deleteJobCardMaterial(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card material ID.' });
  }
  try {
    const deleted = await jobCardMaterialsService.deleteJobCardMaterial(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Job card material not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Job card material deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting job card material:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete job card material.' });
  }
}

module.exports = {
  getJobCardMaterials,
  getJobCardMaterialById,
  createJobCardMaterial,
  updateJobCardMaterial,
  deleteJobCardMaterial,
};
