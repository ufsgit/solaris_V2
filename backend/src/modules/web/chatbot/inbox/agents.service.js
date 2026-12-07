const { pool } = require('../../../../../db');
const { normalizeRole } = require('../../../shared/auth/auth.service');

/**
 * Fetches active users for a company via parameterized SQL (for inbox assignment dropdown).
 */
async function listCompanyAgents(companyId, roleFilter) {
  const [rows] = await pool.query(
    `SELECT
       user_id, user_name, username, email,
       user_type_id, user_type_name, role_id, role_name
     FROM users
     WHERE company_id = ?
       AND is_active = 1
       AND is_deleted = 0
     ORDER BY user_name ASC`,
    [companyId]
  );

  const mapped = rows.map((row) => ({
    userId: row.user_id,
    userName: row.user_name,
    username: row.username,
    email: row.email,
    userTypeId: row.user_type_id,
    userTypeName: row.user_type_name,
    roleId: row.role_id,
    roleName: row.role_name,
    role: normalizeRole(row.role_name, row.user_type_name, row.user_type_id),
  }));

  if (!roleFilter) return mapped;

  const target = String(roleFilter).trim().toLowerCase();
  if (target === 'agent') {
    return mapped.filter((u) => ['agent', 'staff', 'admin', 'superadmin'].includes(u.role));
  }
  return mapped.filter((u) => u.role === target);
}

module.exports = { listCompanyAgents };
