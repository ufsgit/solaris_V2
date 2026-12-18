const { pool } = require('../../../../db');

const VALID_ROLES = ['Admin', 'Manager', 'Operator', 'Viewer'];

const MENU_MODULES = [
  { key: 'dashboard', label: 'Dashboard Overview', order: 1 },
  { key: 'users', label: 'User Management', order: 2 },
  { key: 'branches', label: 'Company & Branches', order: 3 },
  { key: 'customers', label: 'Customer Directory', order: 4 },
  { key: 'billing', label: 'Billing & Invoices', order: 5 },
  { key: 'reports', label: 'Reports & Analytics', order: 6 },
  { key: 'audit', label: 'Audit Logs', order: 7 },
  { key: 'settings', label: 'System Settings', order: 8 },
];

const MENU_KEY_BY_NAME = new Map(
  MENU_MODULES.map((m) => [m.label.toLowerCase(), m.key])
);

function normalizeRole(role) {
  return VALID_ROLES.includes(role) ? role : 'Operator';
}

function buildDefaultPermissions(role) {
  const normalized = normalizeRole(role);
  const map = {};
  for (const mod of MENU_MODULES) {
    if (normalized === 'Admin') {
      map[mod.key] = { view: true, save: true, edit: true, delete: true };
    } else if (normalized === 'Manager') {
      const canManage = mod.key !== 'settings' && mod.key !== 'audit';
      map[mod.key] = {
        view: true,
        save: canManage,
        edit: canManage,
        delete: mod.key === 'customers' || mod.key === 'billing',
      };
    } else if (normalized === 'Operator') {
      const isOperational =
        mod.key === 'dashboard' ||
        mod.key === 'customers' ||
        mod.key === 'billing' ||
        mod.key === 'reports';
      map[mod.key] = {
        view: isOperational,
        save: mod.key === 'customers' || mod.key === 'billing',
        edit: mod.key === 'customers',
        delete: false,
      };
    } else {
      map[mod.key] = {
        view: mod.key === 'dashboard' || mod.key === 'reports',
        save: false,
        edit: false,
        delete: false,
      };
    }
  }
  return map;
}

function statusToFlags(status) {
  if (status === 'Inactive') {
    return { isActive: 0, allowAppLogin: 0 };
  }
  return { isActive: 1, allowAppLogin: 1 };
}

function flagsToStatus(isActive) {
  return Number(isActive) === 1 ? 'Active' : 'Inactive';
}

function formatDateLabel(dateValue) {
  if (!dateValue) {
    return '—';
  }
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) {
    return '—';
  }
  return dt.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatUpdatedLabel(dateValue) {
  if (!dateValue) {
    return 'Just now';
  }
  const dt = new Date(dateValue);
  if (Number.isNaN(dt.getTime())) {
    return 'Just now';
  }
  return dt.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function serializeTeamMembers(teamMembers) {
  if (!Array.isArray(teamMembers) || teamMembers.length === 0) {
    return null;
  }
  const uniqueIds = Array.from(
    new Set(
      teamMembers
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0)
    )
  );
  return uniqueIds.length > 0 ? uniqueIds.join(',') : null;
}

function parseTeamMembers(raw) {
  if (!raw || typeof raw !== 'string') {
    return [];
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return [];
  }
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed
          .map((id) => Number(id))
          .filter((id) => Number.isInteger(id) && id > 0);
      }
    } catch {
      // fall through to comma split
    }
  }
  return trimmed
    .split(',')
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);
}

async function ensureCompany(conn, companyCode, companyName) {
  const cleanName = (companyName || '').trim();
  if (cleanName) {
    const [matchedByName] = await conn.query(
      'SELECT company_id, company_name FROM companies WHERE LOWER(company_name) = LOWER(?) AND is_deleted = 0 LIMIT 1',
      [cleanName]
    );
    if (matchedByName.length > 0) {
      return matchedByName[0];
    }

    const generatedCode =
      (companyCode && String(companyCode).trim()) ||
      `COMP_${Date.now().toString().slice(-6)}`;
    const [codeCheck] = await conn.query(
      'SELECT company_id FROM companies WHERE company_code = ? LIMIT 1',
      [generatedCode]
    );
    const finalCode =
      codeCheck.length > 0
        ? `COMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`
        : generatedCode;

    const [inserted] = await conn.query(
      'INSERT INTO companies (company_name, company_code, is_active, is_deleted) VALUES (?, ?, 1, 0)',
      [cleanName, finalCode]
    );
    return { company_id: inserted.insertId, company_name: cleanName };
  }

  if (companyCode) {
    const [matched] = await conn.query(
      'SELECT company_id, company_name FROM companies WHERE company_code = ? AND is_deleted = 0 LIMIT 1',
      [companyCode]
    );
    if (matched.length > 0) {
      return matched[0];
    }
  }

  const [existing] = await conn.query(
    'SELECT company_id, company_name FROM companies WHERE is_deleted = 0 ORDER BY company_id ASC LIMIT 1'
  );
  if (existing.length > 0) {
    return existing[0];
  }

  const code = companyCode || '1';
  const name = 'Solaris Demo Company';
  const [result] = await conn.query(
    'INSERT INTO companies (company_name, company_code, is_active, is_deleted) VALUES (?, ?, 1, 0)',
    [name, code]
  );
  return { company_id: result.insertId, company_name: name };
}

async function ensureBranch(conn, company, branchName) {
  const cleanName = (branchName || '').trim() || 'Main Branch';
  const [existing] = await conn.query(
    'SELECT branch_id, branch_name FROM branches WHERE company_id = ? AND LOWER(branch_name) = LOWER(?) AND is_deleted = 0 LIMIT 1',
    [company.company_id, cleanName]
  );
  if (existing.length > 0) {
    return existing[0];
  }

  const [result] = await conn.query(
    'INSERT INTO branches (branch_name, company_id, company_name, is_active, is_deleted) VALUES (?, ?, ?, 1, 0)',
    [cleanName, company.company_id, company.company_name]
  );
  return { branch_id: result.insertId, branch_name: cleanName };
}

async function ensureDepartment(conn, company, branch, departmentName) {
  const cleanName = (departmentName || '').trim() || 'General';
  const [existing] = await conn.query(
    'SELECT department_id, department_name FROM departments WHERE company_id = ? AND branch_id = ? AND LOWER(department_name) = LOWER(?) AND is_deleted = 0 LIMIT 1',
    [company.company_id, branch.branch_id, cleanName]
  );
  if (existing.length > 0) {
    return existing[0];
  }

  const [result] = await conn.query(
    'INSERT INTO departments (department_name, company_id, company_name, branch_id, branch_name, is_active, is_deleted) VALUES (?, ?, ?, ?, ?, 1, 0)',
    [
      cleanName,
      company.company_id,
      company.company_name,
      branch.branch_id,
      branch.branch_name,
    ]
  );
  return { department_id: result.insertId, department_name: cleanName };
}

async function ensureRoleAndType(conn, roleName, userTypeId, userTypeName) {
  const normalizedRole = normalizeRole(roleName);
  const [existingRoles] = await conn.query(
    'SELECT role_id, role_name FROM user_roles WHERE LOWER(role_name) = LOWER(?) LIMIT 1',
    [normalizedRole]
  );

  let roleRow;
  if (existingRoles.length > 0) {
    roleRow = existingRoles[0];
  } else {
    const [inserted] = await conn.query(
      'INSERT INTO user_roles (role_name) VALUES (?)',
      [normalizedRole]
    );
    roleRow = { role_id: inserted.insertId, role_name: normalizedRole };
  }

  let typeRow = null;
  const parsedTypeId = Number(userTypeId);
  if (Number.isInteger(parsedTypeId) && parsedTypeId > 0) {
    const [byId] = await conn.query(
      'SELECT user_type_id, user_type_name FROM user_type WHERE delete_status = 0 AND user_type_id = ? LIMIT 1',
      [parsedTypeId]
    );
    typeRow = byId[0] || null;
  }

  if (!typeRow && userTypeName && String(userTypeName).trim()) {
    const [byName] = await conn.query(
      'SELECT user_type_id, user_type_name FROM user_type WHERE delete_status = 0 AND LOWER(user_type_name) = LOWER(?) LIMIT 1',
      [String(userTypeName).trim()]
    );
    typeRow = byName[0] || null;
  }

  if (!typeRow) {
    const targetTypeName = normalizedRole === 'Admin' ? 'Admin' : 'Staff';
    const [typeRows] = await conn.query(
      'SELECT user_type_id, user_type_name FROM user_type WHERE delete_status = 0 AND LOWER(user_type_name) = LOWER(?) LIMIT 1',
      [targetTypeName]
    );
    typeRow = typeRows[0] || null;
  }

  if (!typeRow) {
    const [fallbackTypes] = await conn.query(
      'SELECT user_type_id, user_type_name FROM user_type WHERE delete_status = 0 ORDER BY user_type_id ASC LIMIT 1'
    );
    typeRow = fallbackTypes[0] || { user_type_id: 2, user_type_name: 'Staff' };
  }

  return { roleRow, typeRow };
}

async function ensureMenus(conn) {
  const [existing] = await conn.query(
    'SELECT menu_id, menu_name, menu_order, menu_order_sub FROM menus WHERE is_deleted = 0 ORDER BY menu_order ASC, menu_id ASC'
  );
  const byName = new Map(
    existing.map((m) => [m.menu_name.toLowerCase(), m])
  );

  const [[maxRow]] = await conn.query(
    'SELECT COALESCE(MAX(menu_id), 0) AS maxId FROM menus'
  );
  let nextMenuId = Number(maxRow?.maxId || 0) + 1;

  for (const mod of MENU_MODULES) {
    if (!byName.has(mod.label.toLowerCase())) {
      const menuId = nextMenuId++;
      await conn.query(
        'INSERT INTO menus (menu_id, menu_name, menu_order, is_view, is_save, is_edit, is_delete, is_active, is_deleted) VALUES (?, ?, ?, 1, 1, 1, 1, 1, 0)',
        [menuId, mod.label, mod.order]
      );
      byName.set(mod.label.toLowerCase(), {
        menu_id: menuId,
        menu_name: mod.label,
        menu_order: mod.order,
        menu_order_sub: null,
      });
    }
  }
  return byName;
}

async function saveUserMenuSelections(conn, userId, roleName, menuPermissions) {
  const menusByName = await ensureMenus(conn);
  const permissions = menuPermissions || buildDefaultPermissions(roleName);

  for (const mod of MENU_MODULES) {
    const menu = menusByName.get(mod.label.toLowerCase());
    if (!menu) {
      continue;
    }
    const entry = permissions[mod.key] || {
      view: false,
      save: false,
      edit: false,
      delete: false,
    };

    await conn.query(
      `INSERT INTO user_menu_selection
        (menu_id, menu_name, menu_order, menu_order_sub, user_id, is_view, is_save, is_edit, is_delete)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
        menu_name = VALUES(menu_name),
        menu_order = VALUES(menu_order),
        is_view = VALUES(is_view),
        is_save = VALUES(is_save),
        is_edit = VALUES(is_edit),
        is_delete = VALUES(is_delete)`,
      [
        menu.menu_id,
        menu.menu_name,
        menu.menu_order ?? mod.order,
        menu.menu_order_sub ?? null,
        userId,
        entry.view ? 1 : 0,
        entry.save ? 1 : 0,
        entry.edit ? 1 : 0,
        entry.delete ? 1 : 0,
      ]
    );
  }
}

function mapUserListRow(row) {
  const role = normalizeRole(row.role_name);
  const status = flagsToStatus(row.is_active, row.allow_app_login);

  return {
    id: row.user_id,
    fullName: row.user_name,
    username: row.username,
    email: row.email || '',
    role,
    companyName: row.company_name || '',
    department: row.department_name || '—',
    branch: row.branch_name || '—',
    status,
    workStatusId: row.work_status_id ?? null,
    workStatusName: row.work_status_name || '—',
    workStatusColor: row.work_status_color || '',
    lastActive:
      status === 'Pending'
        ? 'Invite sent'
        : formatUpdatedLabel(row.updated_at || row.created_at),
  };
}

function mapUserDetailRow(row) {
  return {
    ...mapUserListRow(row),
    phone: row.phone || '—',
    password: row.password || '',
    companyName: row.company_name || '',
    userTypeId: row.user_type_id,
    userTypeName: row.user_type_name || '',
    teamMembers: parseTeamMembers(row.team_members),
  };
}

async function fetchPermissionsMapForUsers(userIds) {
  const map = new Map();
  if (!userIds || userIds.length === 0) {
    return map;
  }

  const [rows] = await pool.query(
    'SELECT user_id, menu_name, is_view, is_save, is_edit, is_delete FROM user_menu_selection WHERE user_id IN (?)',
    [userIds]
  );

  for (const row of rows) {
    const moduleKey = MENU_KEY_BY_NAME.get((row.menu_name || '').toLowerCase());
    if (!moduleKey) {
      continue;
    }
    if (!map.has(row.user_id)) {
      map.set(row.user_id, {});
    }
    map.get(row.user_id)[moduleKey] = {
      view: Number(row.is_view) === 1,
      save: Number(row.is_save) === 1,
      edit: Number(row.is_edit) === 1,
      delete: Number(row.is_delete) === 1,
    };
  }

  // Ensure every module key exists for users that have saved permissions
  for (const [userId, perms] of map.entries()) {
    for (const mod of MENU_MODULES) {
      if (!perms[mod.key]) {
        perms[mod.key] = { view: false, save: false, edit: false, delete: false };
      }
    }
    map.set(userId, perms);
  }

  return map;
}

async function listUsers() {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.user_name, u.username, u.email,
            u.company_name, u.branch_name, u.department_name, u.role_name,
            COALESCE(ws.work_status_id, u.work_status_id) AS work_status_id,
            COALESCE(ws.name, u.work_status_name) AS work_status_name,
            COALESCE(ws.color, u.work_status_color) AS work_status_color,
            u.allow_app_login, u.is_active, u.created_at, u.updated_at
     FROM users u
     LEFT JOIN work_status ws
       ON ws.work_status_id = u.work_status_id
      AND ws.is_deleted = 0
     WHERE u.is_deleted = 0
     ORDER BY u.user_id DESC`
  );

  return rows.map((row) => mapUserListRow(row));
}

async function getUserById(userId) {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.user_name, u.username, u.password, u.email, u.phone,
            u.company_name, u.branch_name, u.department_name,
            u.user_type_id, u.user_type_name, u.role_name, u.team_members,
            COALESCE(ws.work_status_id, u.work_status_id) AS work_status_id,
            COALESCE(ws.name, u.work_status_name) AS work_status_name,
            COALESCE(ws.color, u.work_status_color) AS work_status_color,
            u.allow_app_login, u.is_active, u.created_at, u.updated_at
     FROM users u
     LEFT JOIN work_status ws
       ON ws.work_status_id = u.work_status_id
      AND ws.is_deleted = 0
     WHERE u.user_id = ? AND u.is_deleted = 0
     LIMIT 1`,
    [userId]
  );
  if (rows.length === 0) {
    return null;
  }
  return mapUserDetailRow(rows[0]);
}

async function getUserListRowById(userId) {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.user_name, u.username, u.email,
            u.company_name, u.branch_name, u.department_name, u.role_name,
            COALESCE(ws.work_status_id, u.work_status_id) AS work_status_id,
            COALESCE(ws.name, u.work_status_name) AS work_status_name,
            COALESCE(ws.color, u.work_status_color) AS work_status_color,
            u.allow_app_login, u.is_active, u.created_at, u.updated_at
     FROM users u
     LEFT JOIN work_status ws
       ON ws.work_status_id = u.work_status_id
      AND ws.is_deleted = 0
     WHERE u.user_id = ? AND u.is_deleted = 0
     LIMIT 1`,
    [userId]
  );
  if (rows.length === 0) {
    return null;
  }
  return mapUserListRow(rows[0]);
}

async function getUserPermissions(userId) {
  const [rows] = await pool.query(
    'SELECT user_id, user_name, role_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
    [userId]
  );
  if (rows.length === 0) {
    return null;
  }
  const role = normalizeRole(rows[0].role_name);
  const permsMap = await fetchPermissionsMapForUsers([userId]);
  return {
    userId: rows[0].user_id,
    fullName: rows[0].user_name,
    menuPermissions: permsMap.get(userId) || buildDefaultPermissions(role),
  };
}

async function getUserSummary() {
  const [rows] = await pool.query(
    `SELECT
       COUNT(*) AS totalUsers,
       SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeAccounts,
       SUM(CASE WHEN role_name = 'Admin' THEN 1 ELSE 0 END) AS administrators,
       SUM(CASE WHEN is_active = 0 AND allow_app_login = 0 THEN 1 ELSE 0 END) AS pendingInvites,
       SUM(CASE WHEN role_name = 'Manager' THEN 1 ELSE 0 END) AS managers,
       SUM(CASE WHEN role_name = 'Operator' OR role_name IS NULL THEN 1 ELSE 0 END) AS operators,
       SUM(CASE WHEN role_name = 'Viewer' THEN 1 ELSE 0 END) AS viewers
     FROM users
     WHERE is_deleted = 0`
  );

  const row = rows[0] || {};
  const totalUsers = Number(row.totalUsers || 0);
  const administrators = Number(row.administrators || 0);
  const managers = Number(row.managers || 0);
  const operators = Number(row.operators || 0);
  const viewers = Number(row.viewers || 0);

  return {
    totalUsers,
    activeAccounts: Number(row.activeAccounts || 0),
    administrators,
    pendingInvites: Number(row.pendingInvites || 0),
    roleCounts: {
      All: totalUsers,
      Admin: administrators,
      Manager: managers,
      Operator: operators,
      Viewer: viewers,
    },
  };
}

async function getLookups() {
  const [companyRows] = await pool.query(
    'SELECT DISTINCT company_name FROM companies WHERE is_deleted = 0 AND is_active = 1 ORDER BY company_name ASC'
  );
  const [branchRows] = await pool.query(
    'SELECT DISTINCT branch_name FROM branches WHERE is_deleted = 0 AND is_active = 1 ORDER BY branch_name ASC'
  );
  const [deptRows] = await pool.query(
    'SELECT DISTINCT department_name FROM departments WHERE is_deleted = 0 AND is_active = 1 ORDER BY department_name ASC'
  );
  const [userTypeRows] = await pool.query(
    'SELECT user_type_id, user_type_name FROM user_type WHERE delete_status = 0 ORDER BY user_type_id ASC'
  );

  return {
    companies: companyRows.map((r) => r.company_name),
    branches: branchRows.map((r) => r.branch_name),
    departments: deptRows.map((r) => r.department_name),
    userTypes: userTypeRows.map((r) => ({
      id: r.user_type_id,
      name: r.user_type_name,
    })),
  };
}

async function resolveWorkStatus(dbConn, workStatusId) {
  if (workStatusId !== undefined && workStatusId !== null && workStatusId !== '') {
    const parsedId = Number(workStatusId);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      const err = new Error('Invalid working status ID.');
      err.statusCode = 400;
      throw err;
    }
    const [rows] = await dbConn.query(
      `SELECT work_status_id, name, color
       FROM work_status
       WHERE work_status_id = ? AND is_deleted = 0 AND is_active = 1
       LIMIT 1`,
      [parsedId]
    );
    if (rows.length === 0) {
      const err = new Error('Working status not found.');
      err.statusCode = 404;
      throw err;
    }
    return rows[0];
  }

  const [defaultRows] = await dbConn.query(
    `SELECT work_status_id, name, color
     FROM work_status
     WHERE is_deleted = 0 AND is_active = 1
     ORDER BY sort_order ASC, work_status_id ASC
     LIMIT 1`
  );
  return defaultRows[0] || null;
}

async function createUser(payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [dupRows] = await conn.query(
      'SELECT user_id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
      [payload.username.trim()]
    );
    if (dupRows.length > 0) {
      const err = new Error('A user with this username already exists.');
      err.statusCode = 409;
      throw err;
    }

    const company = await ensureCompany(conn, payload.companyCode, payload.companyName);
    const branch = await ensureBranch(conn, company, payload.branch);
    const department = await ensureDepartment(
      conn,
      company,
      branch,
      payload.department
    );
    const { roleRow, typeRow } = await ensureRoleAndType(
      conn,
      payload.role,
      payload.userTypeId,
      payload.userTypeName
    );
    const { isActive, allowAppLogin } = statusToFlags(payload.status);
    const teamMembersValue = serializeTeamMembers(payload.teamMembers);
    const workStatus = await resolveWorkStatus(conn, payload.workStatusId);

    const [insertResult] = await conn.query(
      `INSERT INTO users (
        user_name, username, password, email, phone,
        company_id, company_name, branch_id, branch_name,
        department_id, department_name, user_type_id, user_type_name,
        role_id, role_name, work_status_id, work_status_name, work_status_color,
        allow_app_login, team_members, is_active, is_deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [
        payload.fullName.trim(),
        payload.username.trim(),
        payload.password,
        payload.email.trim(),
        payload.phone ? payload.phone.trim() : null,
        company.company_id,
        company.company_name,
        branch.branch_id,
        branch.branch_name,
        department.department_id,
        department.department_name,
        typeRow.user_type_id,
        typeRow.user_type_name,
        roleRow.role_id,
        roleRow.role_name,
        workStatus ? workStatus.work_status_id : null,
        workStatus ? workStatus.name : null,
        workStatus ? workStatus.color : null,
        allowAppLogin,
        teamMembersValue,
        isActive,
      ]
    );

    await saveUserMenuSelections(
      conn,
      insertResult.insertId,
      roleRow.role_name,
      payload.menuPermissions
    );

    await conn.commit();
    return await getUserListRowById(insertResult.insertId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function updateUser(userId, payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existingRows] = await conn.query(
      'SELECT user_id, company_id FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
      [userId]
    );
    if (existingRows.length === 0) {
      return null;
    }

    const [dupRows] = await conn.query(
      'SELECT user_id FROM users WHERE LOWER(username) = LOWER(?) AND user_id <> ? LIMIT 1',
      [payload.username.trim(), userId]
    );
    if (dupRows.length > 0) {
      const err = new Error('A user with this username already exists.');
      err.statusCode = 409;
      throw err;
    }

    const company = await ensureCompany(conn, payload.companyCode, payload.companyName);
    const branch = await ensureBranch(conn, company, payload.branch);
    const department = await ensureDepartment(
      conn,
      company,
      branch,
      payload.department
    );
    const { roleRow, typeRow } = await ensureRoleAndType(
      conn,
      payload.role,
      payload.userTypeId,
      payload.userTypeName
    );
    const { isActive, allowAppLogin } = statusToFlags(payload.status);
    const teamMembersValue = serializeTeamMembers(payload.teamMembers);

    const fields = [
      'user_name = ?',
      'username = ?',
      'email = ?',
      'phone = ?',
      'company_id = ?',
      'company_name = ?',
      'branch_id = ?',
      'branch_name = ?',
      'department_id = ?',
      'department_name = ?',
      'user_type_id = ?',
      'user_type_name = ?',
      'role_id = ?',
      'role_name = ?',
      'allow_app_login = ?',
      'team_members = ?',
      'is_active = ?',
    ];
    const params = [
      payload.fullName.trim(),
      payload.username.trim(),
      payload.email.trim(),
      payload.phone ? payload.phone.trim() : null,
      company.company_id,
      company.company_name,
      branch.branch_id,
      branch.branch_name,
      department.department_id,
      department.department_name,
      typeRow.user_type_id,
      typeRow.user_type_name,
      roleRow.role_id,
      roleRow.role_name,
      allowAppLogin,
      teamMembersValue,
      isActive,
    ];

    if (payload.workStatusId !== undefined && payload.workStatusId !== null && payload.workStatusId !== '') {
      const workStatus = await resolveWorkStatus(conn, payload.workStatusId);
      fields.push('work_status_id = ?', 'work_status_name = ?', 'work_status_color = ?');
      params.push(workStatus.work_status_id, workStatus.name, workStatus.color);
    }

    if (payload.password && payload.password.trim()) {
      fields.push('password = ?');
      params.push(payload.password);
    }

    params.push(userId);
    await conn.query(
      `UPDATE users SET ${fields.join(', ')} WHERE user_id = ? AND is_deleted = 0`,
      params
    );

    await conn.commit();
    return await getUserListRowById(userId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function updateUserStatus(userId, status) {
  const { isActive, allowAppLogin } = statusToFlags(status);
  const [result] = await pool.query(
    'UPDATE users SET is_active = ?, allow_app_login = ? WHERE user_id = ? AND is_deleted = 0',
    [isActive, allowAppLogin, userId]
  );
  if (result.affectedRows === 0) {
    return null;
  }
  return await getUserListRowById(userId);
}

async function updateUserWorkStatus(userId, workStatusId) {
  const workStatus = await resolveWorkStatus(pool, workStatusId);
  const [result] = await pool.query(
    `UPDATE users
     SET work_status_id = ?,
         work_status_name = ?,
         work_status_color = ?
     WHERE user_id = ? AND is_deleted = 0`,
    [workStatus.work_status_id, workStatus.name, workStatus.color, userId]
  );
  if (result.affectedRows === 0) {
    return null;
  }
  return await getUserListRowById(userId);
}

async function updateUserPermissions(userId, menuPermissions) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      'SELECT user_id, role_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
      [userId]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return null;
    }

    await saveUserMenuSelections(conn, userId, rows[0].role_name, menuPermissions);
    await conn.commit();
    return await getUserPermissions(userId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

async function deleteUser(userId) {
  const [result] = await pool.query(
    'UPDATE users SET is_deleted = 1, is_active = 0 WHERE user_id = ? AND is_deleted = 0',
    [userId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listUsers,
  getUserById,
  getUserPermissions,
  getUserSummary,
  getLookups,
  createUser,
  updateUser,
  updateUserStatus,
  updateUserWorkStatus,
  updateUserPermissions,
  deleteUser,
};
