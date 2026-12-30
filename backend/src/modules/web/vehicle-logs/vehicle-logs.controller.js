const vehicleLogsService = require('../../shared/vehicle-logs/vehicle-logs.service');

async function getVehicleLogs(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const logType = typeof req.query?.logType === 'string' ? req.query.logType : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const vehicleId = req.query?.vehicleId ?? null;
    const serviceRequestId = req.query?.serviceRequestId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await vehicleLogsService.getVehicleLogs({
      search,
      logType,
      isActive,
      vehicleId,
      serviceRequestId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching vehicle logs:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load vehicle logs.' });
  }
}

async function getVehicleLogById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid vehicle log ID.' });
  }
  try {
    const item = await vehicleLogsService.getVehicleLogById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Vehicle log not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching vehicle log:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load vehicle log.' });
  }
}

async function createVehicleLog(req, res) {
  try {
    const created = await vehicleLogsService.createVehicleLog(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Vehicle log created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating vehicle log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create vehicle log.',
    });
  }
}

async function updateVehicleLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid vehicle log ID.' });
  }
  try {
    const updated = await vehicleLogsService.updateVehicleLog(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Vehicle log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Vehicle log updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating vehicle log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update vehicle log.',
    });
  }
}

async function deleteVehicleLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid vehicle log ID.' });
  }
  try {
    const deleted = await vehicleLogsService.deleteVehicleLog(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Vehicle log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Vehicle log deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting vehicle log:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete vehicle log.' });
  }
}

module.exports = {
  getVehicleLogs,
  getVehicleLogById,
  createVehicleLog,
  updateVehicleLog,
  deleteVehicleLog,
};
