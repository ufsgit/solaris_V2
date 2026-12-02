const crypto = require('crypto');
const { pool } = require('../../../../db');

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
 * Authenticates a user for web login using the web_login stored procedure.
 */
async function webLoginUser({ username, password, companyCode }) {
  const [results] = await pool.query('CALL login_web(?, ?)', [username, password]);
  const rows = results[0] || [];

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  const resolvedCompanyCode = companyCode || user.company_code || '';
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

/**
 * Authenticates a user for mobile login using the mobile_login stored procedure.
 */
async function mobileLoginUser({ username, password, companyCode }) {
  const [results] = await pool.query('CALL login_mobile(?, ?)', [username, password]);
  const rows = results[0] || [];

  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  const resolvedCompanyCode = companyCode || user.company_code || '';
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

module.exports = { webLoginUser, mobileLoginUser };
