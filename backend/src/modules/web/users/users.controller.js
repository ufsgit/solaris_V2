const usersService = require('../../shared/users/users.service');
const { verifyToken } = require('../../shared/auth/auth.service');
const { listCompanyAgents } = require('../chatbot/inbox/agents.service');

async function getUsers(req, res) {
  try {
    if (typeof req.query.role === 'string' && req.query.role.trim()) {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
      if (!token) {
        return res.status(401).json({ success: false, message: 'Authentication token is required.' });
      }
      const decoded = verifyToken(token);
      const companyId = Number(decoded?.companyId);
      if (!companyId) {
        return res.status(401).json({ success: false, message: 'Invalid authentication token payload.' });
      }
      const agents = await listCompanyAgents(companyId, req.query.role);
      return res.status(200).json({ success: true, data: agents });
    }

    const users = await usersService.listUsers();
    return res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error('Error listing users:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load users.' });
  }
}

async function getUserById(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }

  try {
    const user = await usersService.getUserById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({ success: true, data: user });
  } catch (error) {
    console.error('Error loading user details:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load user details.' });
  }
}

async function getUserPermissions(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }

  try {
    const perms = await usersService.getUserPermissions(userId);
    if (!perms) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({ success: true, data: perms });
  } catch (error) {
    console.error('Error loading menu permissions:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load menu permissions.' });
  }
}

async function getSummary(req, res) {
  try {
    const summary = await usersService.getUserSummary();
    return res.status(200).json({ success: true, data: summary });
  } catch (error) {
    console.error('Error fetching user summary:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load user summary.' });
  }
}

async function getLookups(req, res) {
  try {
    const lookups = await usersService.getLookups();
    return res.status(200).json({ success: true, data: lookups });
  } catch (error) {
    console.error('Error fetching lookups:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load lookups.' });
  }
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

async function createUser(req, res) {
  const { fullName, username, email, phone, password, confirmPassword } = req.body || {};
  if (!fullName?.trim() || !username?.trim() || !email?.trim() || !phone?.trim() || !password) {
    return res.status(400).json({
      success: false,
      message: 'fullName, username, email, phone, and password are required.',
    });
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.',
    });
  }
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: 'Password and Confirm Password must match.',
    });
  }

  try {
    const created = await usersService.createUser(req.body);
    return res.status(201).json({
      success: true,
      message: `Added ${created.fullName} to Solaris workspace.`,
      data: created,
    });
  } catch (error) {
    if (error.code === 'ER_DATA_TOO_LONG') {
      return res.status(400).json({
        success: false,
        message: 'Input value is too long. Please shorten the username or other fields.',
      });
    }
    const status = error.statusCode || 500;
    console.error('Error creating user:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to create user.',
    });
  }
}

async function updateUser(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }

  const { fullName, username, email, phone, password, confirmPassword } = req.body || {};
  if (!fullName?.trim() || !username?.trim() || !email?.trim() || !phone?.trim()) {
    return res.status(400).json({
      success: false,
      message: 'fullName, username, email, and phone are required.',
    });
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.',
    });
  }
  if ((password || confirmPassword) && password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: 'Password and Confirm Password must match.',
    });
  }

  try {
    const updated = await usersService.updateUser(userId, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Updated profile for ${updated.fullName}.`,
      data: updated,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error updating user:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to update user.',
    });
  }
}

async function updateUserStatus(req, res) {
  const userId = Number(req.params.id);
  const status = req.body?.status;
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }
  if (!['Active', 'Inactive'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status value.' });
  }

  try {
    const updated = await usersService.updateUserStatus(userId, status);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `${updated.fullName} is now ${updated.status}.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating user status:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to update user status.' });
  }
}

async function updateUserWorkStatus(req, res) {
  const userId = Number(req.params.id);
  const workStatusId = Number(req.body?.workStatusId);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }
  if (!Number.isInteger(workStatusId) || workStatusId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid working status ID.' });
  }

  try {
    const updated = await usersService.updateUserWorkStatus(userId, workStatusId);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `${updated.fullName} working status set to ${updated.workStatusName}.`,
      data: updated,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error updating working status:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to update working status.',
    });
  }
}

async function updateUserPermissions(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }

  try {
    const updated = await usersService.updateUserPermissions(
      userId,
      req.body?.menuPermissions || {}
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Menu permissions saved for ${updated.fullName}.`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating permissions:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to update menu permissions.' });
  }
}

async function deleteUser(req, res) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid user ID.' });
  }

  try {
    const deleted = await usersService.deleteUser(userId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'User removed from the directory.',
    });
  } catch (error) {
    console.error('Error deleting user:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete user.' });
  }
}

module.exports = {
  getUsers,
  getUserById,
  getUserPermissions,
  getSummary,
  getLookups,
  createUser,
  updateUser,
  updateUserStatus,
  updateUserWorkStatus,
  updateUserPermissions,
  deleteUser,
};
