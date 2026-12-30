const jobCardsService = require('../../shared/job-cards/job-cards.service');

async function getJobCards(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const serviceRequestId = req.query?.serviceRequestId ?? null;
    const technicianId = req.query?.technicianId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await jobCardsService.getJobCards({
      search,
      status,
      isActive,
      serviceRequestId,
      technicianId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching job cards:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load job cards.' });
  }
}

async function getJobCardById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card ID.' });
  }
  try {
    const item = await jobCardsService.getJobCardById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Job card not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching job card:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load job card.' });
  }
}

async function createJobCard(req, res) {
  try {
    const created = await jobCardsService.createJobCard(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Job card "${created.jobCardNo}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating job card:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create job card.',
    });
  }
}

async function updateJobCard(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card ID.' });
  }
  try {
    const updated = await jobCardsService.updateJobCard(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Job card not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Job card "${updated.jobCardNo}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating job card:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update job card.',
    });
  }
}

async function deleteJobCard(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid job card ID.' });
  }
  try {
    const deleted = await jobCardsService.deleteJobCard(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Job card not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Job card deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting job card:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete job card.' });
  }
}

module.exports = {
  getJobCards,
  getJobCardById,
  createJobCard,
  updateJobCard,
  deleteJobCard,
};
