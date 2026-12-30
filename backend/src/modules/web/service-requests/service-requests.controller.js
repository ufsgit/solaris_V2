const serviceRequestsService = require('../../shared/service-requests/service-requests.service');

async function getServiceRequests(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const customerId = req.query?.customerId ?? null;
    const assignedTechId = req.query?.assignedTechId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await serviceRequestsService.getServiceRequests({
      search,
      status,
      isActive,
      companyId,
      customerId,
      assignedTechId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching service requests:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load service requests.' });
  }
}

async function getServiceRequestById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid service request ID.' });
  }
  try {
    const item = await serviceRequestsService.getServiceRequestById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Service request not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching service request:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load service request.' });
  }
}

async function createServiceRequest(req, res) {
  try {
    const created = await serviceRequestsService.createServiceRequest(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Service request "${created.ticketNo}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating service request:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create service request.',
    });
  }
}

async function updateServiceRequest(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid service request ID.' });
  }
  try {
    const updated = await serviceRequestsService.updateServiceRequest(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Service request not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Service request "${updated.ticketNo}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating service request:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update service request.',
    });
  }
}

async function deleteServiceRequest(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid service request ID.' });
  }
  try {
    const deleted = await serviceRequestsService.deleteServiceRequest(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Service request not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Service request deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting service request:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete service request.' });
  }
}

module.exports = {
  getServiceRequests,
  getServiceRequestById,
  createServiceRequest,
  updateServiceRequest,
  deleteServiceRequest,
};
