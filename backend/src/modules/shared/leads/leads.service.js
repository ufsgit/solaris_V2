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
    assignedTo: row.assigned_to_name || '',
    assignedToName: row.assigned_to_name || '',
    userList: row.user_list || '',
    companyName: row.company_name || '',
    branchName: row.branch_name || '',
    departmentName: row.department_name || '',
    enquiryFor: row.enquiry_for_name || '',
    enquiryForName: row.enquiry_for_name || '',
    statusName: row.status_name || '',
    isFollow: Boolean(row.is_follow),
    color: row.color || '#000000',
    statusTypeName: row.status_type_name || '',
    priority: row.priority_name || '',
    priorityName: row.priority_name || '',
    followUpCount: Number(row.follow_up_count) || 0,
    followUpDate: formatDateTimeInput(row.follow_up_date),
    saleWonDate: formatDateTimeInput(row.sale_won_date),
    saleWonByName: row.sale_won_by_name || '',
    saleLostDate: formatDateTimeInput(row.sale_lost_date),
    saleLostByName: row.sale_lost_by_name || '',
    lossReason: row.loss_reason || '',
    createdByUserName: row.created_by_user_name || '',
    dateAdded: formatDateAdded(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const SP_PLACEHOLDERS = new Array(41).fill('?').join(', ');

/**
 * Executes the single unified stored procedure sp_manage_leads
 * for GET, SAVE, UPDATE, and DELETE operations.
 */
async function callManageLeads(args = {}) {
  const isFollowParam =
    typeof args.isFollow === 'boolean' ? (args.isFollow ? 1 : 0) : null;

  const params = [
    args.operation,
    args.leadId ?? null,
    args.leadName ?? null,
    args.countryCode ?? null,
    args.phone ?? null,
    args.email ?? null,
    args.address ?? null,
    args.assignedTo ?? null,
    args.assignedToName ?? null,
    args.userList ?? null,
    args.companyId ?? null,
    args.companyName ?? null,
    args.branchId ?? null,
    args.branchName ?? null,
    args.departmentId ?? null,
    args.departmentName ?? null,
    args.enquiryForId ?? null,
    args.enquiryForName ?? null,
    args.statusId ?? null,
    args.statusName ?? null,
    isFollowParam,
    args.color ?? null,
    args.statusTypeId ?? null,
    args.statusTypeName ?? null,
    args.priorityId ?? null,
    args.priorityName ?? null,
    args.followUpCount ?? null,
    normalizeDateTime(args.followUpDate),
    null,
    normalizeDateTime(args.saleWonDate),
    args.saleWonById ?? null,
    args.saleWonByName ?? null,
    normalizeDateTime(args.saleLostDate),
    args.saleLostById ?? null,
    args.saleLostByName ?? null,
    args.lossReason ?? null,
    args.createdByUserId ?? null,
    args.createdByUserName ?? null,
    args.page ?? null,
    args.limit ?? null,
    args.search ?? null,
  ];

  const [results] = await pool.query(
    `CALL sp_manage_leads(${SP_PLACEHOLDERS})`,
    params
  );
  return results;
}

/**
 * GET (paginated list) via sp_manage_leads('GET', ...).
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

  const results = await callManageLeads({
    operation: 'GET',
    statusName: status || null,
    priorityName: priority || null,
    page: safePage,
    limit: safeLimit,
    search: search || null,
  });

  const rows = Array.isArray(results[0]) ? results[0] : [];
  const totalRow = Array.isArray(results[1]) ? results[1][0] : null;
  const total = Number(totalRow?.total ?? rows.length) || 0;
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
 * GET (single lead by primary key) via sp_manage_leads('GET', leadId, ...).
 */
async function getLeadById(leadId) {
  const results = await callManageLeads({
    operation: 'GET',
    leadId,
  });
  const rows = Array.isArray(results[0]) ? results[0] : [];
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
 * SAVE via sp_manage_leads('SAVE', ...).
 */
async function createLead(payload) {
  const results = await callManageLeads({
    operation: 'SAVE',
    ...payload,
  });
  const rows = Array.isArray(results[0]) ? results[0] : [];
  return rows.length > 0 ? mapLeadRow(rows[0]) : null;
}

/**
 * UPDATE via sp_manage_leads('UPDATE', leadId, ...).
 */
async function updateLead(leadId, payload) {
  const results = await callManageLeads({
    operation: 'UPDATE',
    leadId,
    ...payload,
  });
  const rows = Array.isArray(results[0]) ? results[0] : [];
  return rows.length > 0 ? mapLeadRow(rows[0]) : null;
}

/**
 * DELETE (soft delete) via sp_manage_leads('DELETE', leadId, ...).
 */
async function deleteLead(leadId) {
  const results = await callManageLeads({
    operation: 'DELETE',
    leadId,
  });
  const rows = Array.isArray(results[0]) ? results[0] : [];
  const affectedRows = rows[0]?.affected_rows ?? 0;
  return Number(affectedRows) > 0;
}

module.exports = {
  getLeads,
  getLeadById,
  getLeadOptions,
  createLead,
  updateLead,
  deleteLead,
};
