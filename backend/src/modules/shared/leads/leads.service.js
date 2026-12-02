const { pool } = require('../../../../db');

function formatDateAdded(value) {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`;
}

function formatDateTimeInput(value) {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function normalizeDateTime(value) {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const normalized = trimmed.replace('T', ' ');
  return normalized.length === 16 ? `${normalized}:00` : normalized;
}

function mapLeadRow(row) {
  return {
    id: row.lead_id,
    leadCode: `L${String(row.lead_id).padStart(6, '0')}`,
    leadName: row.lead_name || '',
    countryCode: row.country_code || '',
    phone: row.phone || '',
    phoneNumber: row.phone || '',
    email: row.email || '',
    address: row.address || '',
    assignedToName: row.assigned_to_name || '',
    assignedTo: row.assigned_to_name || '',
    userList: row.user_list || '',
    companyName: row.company_name || '',
    branchName: row.branch_name || '',
    departmentName: row.department_name || '',
    enquiryForName: row.enquiry_for_name || '',
    enquiryFor: row.enquiry_for_name || '',
    statusName: row.status_name || '',
    isFollow: Boolean(row.is_follow),
    color: row.color || '#000000',
    statusTypeName: row.status_type_name || '',
    priorityName: row.priority_name || '',
    priority: row.priority_name || '',
    followUpDate: formatDateTimeInput(row.follow_up_date),
    lossReason: row.loss_reason || '',
    dateAdded: formatDateAdded(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SELECT_LEAD_COLUMNS = `
  lead_id,
  lead_name,
  country_code,
  phone,
  email,
  address,
  assigned_to,
  assigned_to_name,
  user_list,
  company_id,
  company_name,
  branch_id,
  branch_name,
  department_id,
  department_name,
  enquiry_for_id,
  enquiry_for_name,
  status_id,
  status_name,
  is_follow,
  color,
  status_type_id,
  status_type_name,
  priority_id,
  priority_name,
  follow_up_date,
  loss_reason,
  created_at,
  updated_at
`;

async function resolveForeignKeys(payload) {
  let statusId = null;
  let statusColor = '#000000';
  let statusTypeId = null;
  let statusTypeName = payload.statusTypeName || null;
  let statusIsFollow = 0;

  if (payload.statusName) {
    const [rows] = await pool.query(
      `SELECT
         s.status_id,
         s.color,
         s.is_follow,
         s.status_type_id,
         COALESCE(NULLIF(s.status_type_name, ''), st.status_type_name) AS resolved_status_type_name
       FROM status s
       LEFT JOIN status_types st ON st.status_type_id = s.status_type_id
       WHERE s.status_name = ? AND s.is_deleted = 0
       LIMIT 1`,
      [payload.statusName]
    );
    if (rows.length > 0) {
      statusId = rows[0].status_id;
      statusColor = rows[0].color || '#000000';
      statusIsFollow = rows[0].is_follow ? 1 : 0;
      if (!statusTypeName) {
        statusTypeId = rows[0].status_type_id || null;
        statusTypeName = rows[0].resolved_status_type_name || null;
      }
    }
  }

  if (payload.statusTypeName) {
    const [stRows] = await pool.query(
      'SELECT status_type_id, status_type_name FROM status_types WHERE status_type_name = ? LIMIT 1',
      [payload.statusTypeName]
    );
    if (stRows.length > 0) {
      statusTypeId = stRows[0].status_type_id;
      statusTypeName = stRows[0].status_type_name;
    }
  }

  let priorityId = null;
  if (payload.priorityName) {
    const [rows] = await pool.query(
      'SELECT priority_id FROM priorities WHERE priority_name = ? AND is_deleted = 0 LIMIT 1',
      [payload.priorityName]
    );
    if (rows.length > 0) priorityId = rows[0].priority_id;
  }

  let assignedToId = null;
  if (payload.assignedToName) {
    const [rows] = await pool.query(
      'SELECT user_id FROM users WHERE user_name = ? AND is_deleted = 0 LIMIT 1',
      [payload.assignedToName]
    );
    if (rows.length > 0) assignedToId = rows[0].user_id;
  }

  let companyId = null;
  if (payload.companyName) {
    const [rows] = await pool.query(
      'SELECT company_id FROM companies WHERE company_name = ? AND is_deleted = 0 LIMIT 1',
      [payload.companyName]
    );
    if (rows.length > 0) companyId = rows[0].company_id;
  }

  let branchId = null;
  if (payload.branchName) {
    const [rows] = await pool.query(
      'SELECT branch_id FROM branches WHERE branch_name = ? AND is_deleted = 0 LIMIT 1',
      [payload.branchName]
    );
    if (rows.length > 0) branchId = rows[0].branch_id;
  }

  let departmentId = null;
  if (payload.departmentName) {
    const [rows] = await pool.query(
      'SELECT department_id FROM departments WHERE department_name = ? AND is_deleted = 0 LIMIT 1',
      [payload.departmentName]
    );
    if (rows.length > 0) departmentId = rows[0].department_id;
  }

  let enquiryForId = null;
  if (payload.enquiryForName) {
    const [rows] = await pool.query(
      'SELECT enquiry_for_id FROM enquiry_for WHERE enquiry_for_name = ? AND is_deleted = 0 LIMIT 1',
      [payload.enquiryForName]
    );
    if (rows.length > 0) enquiryForId = rows[0].enquiry_for_id;
  }

  const isFollow =
    typeof payload.isFollow === 'boolean'
      ? payload.isFollow
        ? 1
        : 0
      : statusIsFollow;

  return {
    statusId,
    statusColor,
    statusTypeId,
    statusTypeName,
    priorityId,
    assignedToId,
    companyId,
    branchId,
    departmentId,
    enquiryForId,
    isFollow,
  };
}

/**
 * Fetches paginated active (non-deleted) leads directly from the leads table.
 */
async function getLeads({
  page = 1,
  limit = 10,
  search = '',
  status = '',
  priority = '',
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const whereClauses = ['is_deleted = 0'];
  const params = [];

  if (status) {
    whereClauses.push('status_name = ?');
    params.push(status);
  }

  if (priority) {
    whereClauses.push('priority_name = ?');
    params.push(priority);
  }

  if (search) {
    const like = `%${search}%`;
    whereClauses.push(
      '(lead_name LIKE ? OR phone LIKE ? OR status_name LIKE ? OR priority_name LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  const whereSql = whereClauses.join(' AND ');

  const [[countRows], [rows]] = await Promise.all([
    pool.query(`SELECT COUNT(*) AS total FROM leads WHERE ${whereSql}`, params),
    pool.query(
      `SELECT ${SELECT_LEAD_COLUMNS}
       FROM leads
       WHERE ${whereSql}
       ORDER BY lead_id DESC
       LIMIT ? OFFSET ?`,
      [...params, safeLimit, offset]
    ),
  ]);

  const total = Number(countRows[0]?.total) || 0;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  return {
    items: rows.map(mapLeadRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single active lead by ID directly from the leads table.
 */
async function getLeadById(leadId) {
  const [rows] = await pool.query(
    `SELECT ${SELECT_LEAD_COLUMNS}
     FROM leads
     WHERE lead_id = ? AND is_deleted = 0
     LIMIT 1`,
    [leadId]
  );

  return rows.length > 0 ? mapLeadRow(rows[0]) : null;
}

/**
 * Fetches dynamic dropdown options from existing database tables.
 */
async function getLeadOptions() {
  const [
    [statusRows],
    [statusTypeRows],
    [priorityRows],
    [userRows],
    [countryRows],
    [companyRows],
    [branchRows],
    [departmentRows],
    [enquiryRows],
  ] = await Promise.all([
    pool.query(
      'SELECT status_name FROM status WHERE is_deleted = 0 AND is_active = 1 ORDER BY sequence ASC, status_id ASC'
    ),
    pool.query(
      'SELECT status_type_name FROM status_types ORDER BY status_type_id ASC'
    ),
    pool.query(
      'SELECT priority_name FROM priorities WHERE is_deleted = 0 AND is_active = 1 ORDER BY priority_id ASC'
    ),
    pool.query(
      'SELECT user_name FROM users WHERE is_deleted = 0 AND is_active = 1 ORDER BY user_name ASC'
    ),
    pool.query(
      'SELECT country_name, phone_code FROM countries WHERE is_deleted = 0 AND is_active = 1 ORDER BY country_name ASC'
    ),
    pool.query(
      'SELECT company_name FROM companies WHERE is_deleted = 0 AND is_active = 1 ORDER BY company_name ASC'
    ),
    pool.query(
      'SELECT branch_name FROM branches WHERE is_deleted = 0 AND is_active = 1 ORDER BY branch_name ASC'
    ),
    pool.query(
      'SELECT department_name FROM departments WHERE is_deleted = 0 AND is_active = 1 ORDER BY department_name ASC'
    ),
    pool.query(
      'SELECT enquiry_for_name FROM enquiry_for WHERE is_deleted = 0 AND is_active = 1 ORDER BY enquiry_for_name ASC'
    ),
  ]);

  return {
    statuses: statusRows.map((r) => r.status_name).filter(Boolean),
    statusTypes: statusTypeRows.map((r) => r.status_type_name).filter(Boolean),
    priorities: priorityRows.map((r) => r.priority_name).filter(Boolean),
    assignees: userRows.map((r) => r.user_name).filter(Boolean),
    countries: countryRows
      .map((r) => ({
        name: r.country_name || '',
        phoneCode: r.phone_code || '',
      }))
      .filter((c) => c.phoneCode || c.name),
    companies: companyRows.map((r) => r.company_name).filter(Boolean),
    branches: branchRows.map((r) => r.branch_name).filter(Boolean),
    departments: departmentRows.map((r) => r.department_name).filter(Boolean),
    enquiries: enquiryRows.map((r) => r.enquiry_for_name).filter(Boolean),
  };
}

/**
 * Inserts a new lead directly into the leads table (lead_id is auto-generated).
 */
async function createLead(payload) {
  const fk = await resolveForeignKeys(payload);

  const [userRows] = await pool.query(
    'SELECT user_id, user_name FROM users WHERE is_deleted = 0 ORDER BY user_id ASC LIMIT 1'
  );
  const createdById = userRows.length > 0 ? userRows[0].user_id : null;
  const createdByName = userRows.length > 0 ? userRows[0].user_name : 'System';

  const [result] = await pool.query(
    `INSERT INTO leads (
       lead_name,
       country_code,
       phone,
       email,
       address,
       assigned_to,
       assigned_to_name,
       user_list,
       company_id,
       company_name,
       branch_id,
       branch_name,
       department_id,
       department_name,
       enquiry_for_id,
       enquiry_for_name,
       status_id,
       status_name,
       is_follow,
       color,
       status_type_id,
       status_type_name,
       priority_id,
       priority_name,
       follow_up_date,
       loss_reason,
       created_by_user_id,
       created_by_user_name,
       is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    [
      payload.leadName,
      payload.countryCode || null,
      payload.phone || null,
      payload.email || null,
      payload.address || null,
      fk.assignedToId,
      payload.assignedToName || null,
      payload.userList || null,
      fk.companyId,
      payload.companyName || null,
      fk.branchId,
      payload.branchName || null,
      fk.departmentId,
      payload.departmentName || null,
      fk.enquiryForId,
      payload.enquiryForName || null,
      fk.statusId,
      payload.statusName || null,
      fk.isFollow,
      fk.statusColor,
      fk.statusTypeId,
      fk.statusTypeName,
      fk.priorityId,
      payload.priorityName || null,
      normalizeDateTime(payload.followUpDate),
      payload.lossReason || null,
      createdById,
      createdByName,
    ]
  );

  return getLeadById(result.insertId);
}

/**
 * Updates an existing active lead directly in the leads table.
 */
async function updateLead(leadId, payload) {
  const fk = await resolveForeignKeys(payload);

  const [result] = await pool.query(
    `UPDATE leads
     SET
       lead_name = ?,
       country_code = ?,
       phone = ?,
       email = ?,
       address = ?,
       assigned_to = ?,
       assigned_to_name = ?,
       user_list = ?,
       company_id = ?,
       company_name = ?,
       branch_id = ?,
       branch_name = ?,
       department_id = ?,
       department_name = ?,
       enquiry_for_id = ?,
       enquiry_for_name = ?,
       status_id = ?,
       status_name = ?,
       is_follow = ?,
       color = ?,
       status_type_id = ?,
       status_type_name = ?,
       priority_id = ?,
       priority_name = ?,
       follow_up_date = ?,
       loss_reason = ?
     WHERE lead_id = ? AND is_deleted = 0`,
    [
      payload.leadName,
      payload.countryCode || null,
      payload.phone || null,
      payload.email || null,
      payload.address || null,
      fk.assignedToId,
      payload.assignedToName || null,
      payload.userList || null,
      fk.companyId,
      payload.companyName || null,
      fk.branchId,
      payload.branchName || null,
      fk.departmentId,
      payload.departmentName || null,
      fk.enquiryForId,
      payload.enquiryForName || null,
      fk.statusId,
      payload.statusName || null,
      fk.isFollow,
      fk.statusColor,
      fk.statusTypeId,
      fk.statusTypeName,
      fk.priorityId,
      payload.priorityName || null,
      normalizeDateTime(payload.followUpDate),
      payload.lossReason || null,
      leadId,
    ]
  );

  if (result.affectedRows === 0) {
    return null;
  }

  return getLeadById(leadId);
}

/**
 * Soft-deletes a lead directly in the leads table (sets is_deleted = 1).
 */
async function deleteLead(leadId) {
  const [result] = await pool.query(
    'UPDATE leads SET is_deleted = 1 WHERE lead_id = ? AND is_deleted = 0',
    [leadId]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getLeads,
  getLeadById,
  getLeadOptions,
  createLead,
  updateLead,
  deleteLead,
};
