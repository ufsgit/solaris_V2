const vehiclesService = require('../../shared/vehicles/vehicles.service');

async function getVehicles(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const assignedTechId = req.query?.assignedTechId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await vehiclesService.getVehicles({
      search,
      isActive,
      companyId,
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
    console.error('Error fetching vehicles:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load vehicles.' });
  }
}

async function getVehicleById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid vehicle ID.' });
  }
  try {
    const item = await vehiclesService.getVehicleById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching vehicle:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load vehicle.' });
  }
}

async function createVehicle(req, res) {
  try {
    const created = await vehiclesService.createVehicle(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Vehicle "${created.regNumber}" created successfully.`,
      data: created,
    });
  } catch (error) {
    console.error('Error creating vehicle:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create vehicle.',
    });
  }
}

async function updateVehicle(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid vehicle ID.' });
  }
  try {
    const updated = await vehiclesService.updateVehicle(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Vehicle "${updated.regNumber}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating vehicle:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update vehicle.',
    });
  }
}

async function deleteVehicle(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid vehicle ID.' });
  }
  try {
    const deleted = await vehiclesService.deleteVehicle(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Vehicle not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Vehicle deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting vehicle:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete vehicle.' });
  }
}

module.exports = {
  getVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle,
};
