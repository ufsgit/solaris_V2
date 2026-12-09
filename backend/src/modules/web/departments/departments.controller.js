const departmentsService = require('../../shared/departments/departments.service');

async function getBranches(req, res) {
  try {
    const branches = await departmentsService.listBranches();
    return res.status(200).json({ success: true, data: branches });
  } catch (error) {
    console.error('Error listing branches:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load branches.' });
  }
}

async function getDepartments(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 10));
    const result = await departmentsService.listDepartmentsPaginated({ search, page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error listing departments:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load departments.' });
  }
}

async function getDepartmentById(req, res) {
  const departmentId = Number(req.params.id);
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid department ID.' });
  }

  try {
    const department = await departmentsService.getDepartmentById(departmentId);
    if (!department) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    return res.status(200).json({ success: true, data: department });
  } catch (error) {
    console.error('Error fetching department:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load department.' });
  }
}

async function createDepartment(req, res) {
  try {
    const created = await departmentsService.createDepartment(req.body || {});
    return res.status(201).json({
      success: true,
      message: `Department "${created.departmentName}" added successfully.`,
      data: created,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error creating department:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to create department.',
    });
  }
}

async function updateDepartment(req, res) {
  const departmentId = Number(req.params.id);
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid department ID.' });
  }

  try {
    const updated = await departmentsService.updateDepartment(departmentId, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Department "${updated.departmentName}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error updating department:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to update department.',
    });
  }
}

async function deleteDepartment(req, res) {
  const departmentId = Number(req.params.id);
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid department ID.' });
  }

  try {
    const deleted = await departmentsService.deleteDepartment(departmentId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Department deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting department:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete department.' });
  }
}

async function getDepartmentCustomFields(req, res) {
  const departmentId = Number(req.params.id);
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid department ID.' });
  }

  try {
    const data = await departmentsService.getDepartmentCustomFields(departmentId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching department custom fields:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load department custom fields.' });
  }
}

async function saveDepartmentCustomFields(req, res) {
  const departmentId = Number(req.params.id);
  if (!Number.isInteger(departmentId) || departmentId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid department ID.' });
  }

  try {
    const data = await departmentsService.saveDepartmentCustomFields(
      departmentId,
      Array.isArray(req.body?.selections) ? req.body.selections : []
    );
    if (!data) {
      return res.status(404).json({ success: false, message: 'Department not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Custom fields saved successfully.',
      data,
    });
  } catch (error) {
    console.error('Error saving department custom fields:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to save department custom fields.' });
  }
}

module.exports = {
  getBranches,
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment,
  getDepartmentCustomFields,
  saveDepartmentCustomFields,
};
