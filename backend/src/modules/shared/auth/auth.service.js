const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { pool } = require('../../../../db');

const TOKEN_SECRET = process.env.JWT_SECRET || 'solaris-v2-dev-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

function normalizeRole(roleName, userTypeName, userTypeId) {
  const raw = String(roleName || userTypeName || '').trim().toLowerCase();
  if (raw === 'superadmin' || raw === 'super admin') return 'superadmin';
  if (raw === 'admin' || Number(userTypeId) === 1) return 'admin';
  if (raw === 'agent' || raw === 'staff' || Number(userTypeId) === 2) return 'agent';
  return raw || 'agent';
}

function createToken(payload) {
  return jwt.sign(payload, TOKEN_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  return jwt.verify(token, TOKEN_SECRET);
}

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 10);
}

async function verifyPassword(plainPassword, storedPassword) {
  if (!storedPassword) return false;
  if (/^\$2[aby]\$\d{2}\$/.test(storedPassword)) {
    return bcrypt.compare(plainPassword, storedPassword);
  }
  return storedPassword === plainPassword;
}

/**
 * Authenticates a user for web login using the login_web stored procedure.
 */
async function webLoginUser({ username, password, companyCode }) {
  const [results] = await pool.query('CALL login_web(?, ?)', [username, password]);
  const rows = results[0] || [];

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  const resolvedCompanyCode = companyCode || user.company_code || '';
  const role = normalizeRole(user.role_name, user.user_type_name, user.user_type_id);

  const token = createToken({
    sub: user.user_id,
    userId: user.user_id,
    username: user.username,
    companyId: user.company_id,
    companyCode: resolvedCompanyCode,
    role,
    userTypeId: user.user_type_id,
  });

  return {
    token,
    user: {
      id: user.user_id,
      username: user.username,
      userName: user.user_name,
      email: user.email,
      companyId: user.company_id,
      companyName: user.company_name,
      companyCode: resolvedCompanyCode,
      branchName: user.branch_name,
      departmentName: user.department_name,
      role,
      roleLabel: user.role_name || user.user_type_name,
    },
  };
}

/**
 * Authenticates a user for mobile login using the login_mobile stored procedure.
 */
async function mobileLoginUser({ username, password, companyCode }) {
  const [results] = await pool.query('CALL login_mobile(?, ?)', [username, password]);
  const rows = results[0] || [];

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  const resolvedCompanyCode = companyCode || user.company_code || '';
  const role = normalizeRole(user.role_name, user.user_type_name, user.user_type_id);

  const token = createToken({
    sub: user.user_id,
    userId: user.user_id,
    username: user.username,
    companyId: user.company_id,
    companyCode: resolvedCompanyCode,
    role,
    userTypeId: user.user_type_id,
  });

  return {
    token,
    user: {
      id: user.user_id,
      username: user.username,
      userName: user.user_name,
      email: user.email,
      companyId: user.company_id,
      companyName: user.company_name,
      companyCode: resolvedCompanyCode,
      branchName: user.branch_name,
      departmentName: user.department_name,
      role,
      roleLabel: user.role_name || user.user_type_name,
    },
  };
}

module.exports = {
  webLoginUser,
  mobileLoginUser,
  createToken,
  verifyToken,
  normalizeRole,
  hashPassword,
  verifyPassword,
};
