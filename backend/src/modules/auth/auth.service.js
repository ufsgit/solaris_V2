const crypto = require('crypto');
const { pool } = require('../../../db');

const TOKEN_SECRET = process.env.JWT_SECRET || 'solaris-v2-dev-secret';

function createToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

/**
 * Authenticates an active, non-deleted user against the solarisv2 MySQL database.
 */
async function loginUser({ username, password, companyCode }) {
  const [rows] = await pool.query(
    `SELECT
       u.user_id,
       u.user_name,
       u.username,
       u.password,
       u.email,
       u.company_id,
       u.company_name,
       u.branch_id,
       u.branch_name,
       u.department_id,
       u.department_name,
       u.user_type_id,
       u.user_type_name,
       u.role_id,
       u.role_name,
       c.company_code AS db_company_code
     FROM users u
     LEFT JOIN companies c ON c.company_id = u.company_id
     WHERE u.username = ?
       AND u.is_active = 1
       AND u.is_deleted = 0
     LIMIT 1`,
    [username]
  );

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  if (user.password !== password) {
    return null;
  }

  const resolvedCompanyCode = companyCode || user.db_company_code || '';
  const token = createToken({
    sub: user.user_id,
    username: user.username,
    companyId: user.company_id,
    companyCode: resolvedCompanyCode,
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
      role: user.role_name || user.user_type_name,
    },
  };
}

module.exports = { loginUser };
