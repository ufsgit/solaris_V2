const jobCardPhotosService = require('../../shared/job-card-photos/job-card-photos.service');

async function getJobCardPhotos(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const jobCardId = req.query?.jobCardId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await jobCardPhotosService.getJobCardPhotos({
      search,
      isActive,
      jobCardId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching job card photos:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load job card photos.' });
  }
}

async function getJobCardPhotoById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card photo ID.' });
  }
  try {
    const item = await jobCardPhotosService.getJobCardPhotoById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Job card photo not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching job card photo:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load job card photo.' });
  }
}

async function createJobCardPhoto(req, res) {
  try {
    const created = await jobCardPhotosService.createJobCardPhoto(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Job card photo added successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating job card photo:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create job card photo.',
    });
  }
}

async function updateJobCardPhoto(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card photo ID.' });
  }
  try {
    const updated = await jobCardPhotosService.updateJobCardPhoto(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Job card photo not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Job card photo updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating job card photo:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update job card photo.',
    });
  }
}

async function deleteJobCardPhoto(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card photo ID.' });
  }
  try {
    const deleted = await jobCardPhotosService.deleteJobCardPhoto(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Job card photo not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Job card photo deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting job card photo:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete job card photo.' });
  }
}

module.exports = {
  getJobCardPhotos,
  getJobCardPhotoById,
  createJobCardPhoto,
  updateJobCardPhoto,
  deleteJobCardPhoto,
};
