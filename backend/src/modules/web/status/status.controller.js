const statusService = require('../../shared/status/status.service');

async function getStatuses(req, res) {
  try {
    const statuses = await statusService.listStatuses({
      search: req.query.search,
      viewInId: req.query.viewInId,
      statusTypeId: req.query.statusTypeId,
      isActive: req.query.isActive,
    });
    return res.status(200).json({ success: true, data: statuses });
  } catch (error) {
    console.error('Error listing statuses:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load statuses.' });
  }
}

async function getLookups(req, res) {
  try {
    const lookups = await statusService.getLookups();
    return res.status(200).json({ success: true, data: lookups });
  } catch (error) {
    console.error('Error fetching status lookups:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load status lookups.' });
  }
}

async function getStatusById(req, res) {
  const statusId = Number(req.params.id);
  if (!Number.isInteger(statusId) || statusId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid status ID.' });
  }

  try {
    const item = await statusService.getStatusById(statusId);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Status not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching status:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load status.' });
  }
}

async function createStatus(req, res) {
  try {
    const created = await statusService.createStatus(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Created status "${created.statusName}".`,
      data: created,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error creating status:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to create status.',
    });
  }
}

async function updateStatus(req, res) {
  const statusId = Number(req.params.id);
  if (!Number.isInteger(statusId) || statusId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid status ID.' });
  }

  try {
    const updated = await statusService.updateStatus(statusId, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Status not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Updated status "${updated.statusName}".`,
      data: updated,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error updating status:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to update status.',
    });
  }
}

async function toggleStatusActive(req, res) {
  const statusId = Number(req.params.id);
  if (!Number.isInteger(statusId) || statusId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid status ID.' });
  }

  if (typeof req.body?.isActive !== 'boolean') {
    return res.status(400).json({ success: false, message: 'isActive boolean is required.' });
  }

  try {
    const updated = await statusService.toggleStatusActive(statusId, req.body.isActive);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Status not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `"${updated.statusName}" is now ${updated.isActive ? 'Active' : 'Inactive'}.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error toggling status active state:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update status state.' });
  }
}

async function deleteStatus(req, res) {
  const statusId = Number(req.params.id);
  if (!Number.isInteger(statusId) || statusId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid status ID.' });
  }

  try {
    const deleted = await statusService.deleteStatus(statusId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Status not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Status deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting status:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete status.' });
  }
}

module.exports = {
  getStatuses,
  getLookups,
  getStatusById,
  createStatus,
  updateStatus,
  toggleStatusActive,
  deleteStatus,
};
