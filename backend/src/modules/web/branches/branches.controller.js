const branchesService = require('../../shared/branches/branches.service');

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

function validateBranchPayload(body) {
  const branchName =
    typeof body?.branchName === 'string' ? body.branchName.trim() : '';
  if (!branchName) {
    return 'Branch name is required.';
  }
  if (branchName.length > 255) {
    return 'Branch name must be 255 characters or fewer.';
  }

  const companyId = Number(body?.companyId);
  if (!Number.isInteger(companyId) || companyId <= 0) {
    return 'Company is required.';
  }

  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  if (email && !EMAIL_REGEX.test(email)) {
    return 'Please enter a valid email address.';
  }

  return null;
}

async function getBranches(req, res) {
  try {
    const branches = await branchesService.listBranches();
    return res.status(200).json({ success: true, data: branches });
  } catch (error) {
    console.error('Error listing branches:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load branches.',
    });
  }
}

async function getCompanies(req, res) {
  try {
    const companies = await branchesService.listCompanies();
    return res.status(200).json({ success: true, data: companies });
  } catch (error) {
    console.error('Error listing companies for branches:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load companies.',
    });
  }
}

async function getBranchById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid branch ID.',
    });
  }

  try {
    const branch = await branchesService.getBranchById(id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found.',
      });
    }
    return res.status(200).json({ success: true, data: branch });
  } catch (error) {
    console.error('Error loading branch:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load branch details.',
    });
  }
}

async function createBranch(req, res) {
  const validationError = validateBranchPayload(req.body);
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const branch = await branchesService.createBranch(req.body);
    return res.status(201).json({
      success: true,
      message: `${branch.branchName} added successfully.`,
      data: branch,
    });
  } catch (error) {
    console.error('Error creating branch:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create branch.',
    });
  }
}

async function updateBranch(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid branch ID.',
    });
  }

  const validationError = validateBranchPayload(req.body);
  if (validationError) {
    return res.status(400).json({
      success: false,
      message: validationError,
    });
  }

  try {
    const branch = await branchesService.updateBranch(id, req.body);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found.',
      });
    }
    return res.status(200).json({
      success: true,
      message: `${branch.branchName} updated successfully.`,
      data: branch,
    });
  } catch (error) {
    console.error('Error updating branch:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update branch.',
    });
  }
}

async function updateBranchStatus(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid branch ID.',
    });
  }

  if (typeof req.body?.isActive !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'isActive boolean flag is required.',
    });
  }

  try {
    const branch = await branchesService.updateBranchStatus(
      id,
      req.body.isActive
    );
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found.',
      });
    }
    return res.status(200).json({
      success: true,
      message: `${branch.branchName} is now ${branch.isActive ? 'Active' : 'Inactive'}.`,
      data: branch,
    });
  } catch (error) {
    console.error('Error updating branch status:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update branch status.',
    });
  }
}

async function deleteBranch(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid branch ID.',
    });
  }

  try {
    const deleted = await branchesService.deleteBranch(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Branch not found.',
      });
    }
    return res.status(200).json({
      success: true,
      message: 'Branch deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting branch:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete branch.',
    });
  }
}

module.exports = {
  getBranches,
  getCompanies,
  getBranchById,
  createBranch,
  updateBranch,
  updateBranchStatus,
  deleteBranch,
};
