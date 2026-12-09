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

function cleanStr(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function extractEnquiryForName(row) {
  if (!row) return '';
  if (typeof row.enquiry_for_name === 'string' && row.enquiry_for_name.trim()) {
    return row.enquiry_for_name.trim();
  }
  const raw = row.enquiry_for;
  if (raw === null || raw === undefined || raw === '') return '';
  let parsed = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return trimmed;
    }
  }
  if (typeof parsed === 'string') return parsed.trim();
  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          return String(item.name || item.enquiryForName || item.enquiry_for_name || item.label || '').trim();
        }
        return '';
      })
      .filter(Boolean)
      .join(', ');
  }
  if (parsed && typeof parsed === 'object') {
    return String(
      parsed.name || parsed.enquiryForName || parsed.enquiry_for_name || parsed.label || ''
    ).trim();
  }
  return '';
}

function buildEnquiryForJson(enquiryForId, enquiryForName) {
  const name = cleanStr(enquiryForName);
  if (!name && !enquiryForId) return null;
  return JSON.stringify([{ id: enquiryForId || null, name: name || '' }]);
}

let leadsSchemaPromise = null;
function getLeadsSchemaFlags() {
  if (!leadsSchemaPromise) {
    leadsSchemaPromise = pool
      .query('SHOW COLUMNS FROM leads')
      .then(([cols]) => {
        const names = new Set(cols.map((c) => c.Field));
        return {
          hasEnquiryForJson: names.has('enquiry_for'),
          hasEnquiryForId: names.has('enquiry_for_id'),
          hasEnquiryForName: names.has('enquiry_for_name'),
        };
      })
      .catch(() => ({
        hasEnquiryForJson: true,
        hasEnquiryForId: false,
        hasEnquiryForName: false,
      }));
  }
  return leadsSchemaPromise;
}

const MOBILE_LEAD_COLUMNS = [
  'lead_id',
  'lead_name',
  'country_code',
  'phone',
  'enquiry_for',
  'status_name',
  'is_follow',
  'color',
  'priority_name',
  'assigned_to_name',
  'follow_up_date',
  'created_at',
].join(', ');

function mapMobileLeadRow(row) {
  return {
    id: row.lead_id,
    leadCode: `L${String(row.lead_id).padStart(6, '0')}`,
    leadName: row.lead_name || '',
    countryCode: row.country_code || '',
    phone: row.phone || '',
    enquiryFor: extractEnquiryForName(row),
    statusName: row.status_name || '',
    isFollow: Boolean(row.is_follow),
    color: row.color || '#000000',
    priority: row.priority_name || '',
    assignedTo: row.assigned_to_name || '',
    followUpDate: formatDateTimeInput(row.follow_up_date),
    dateAdded: formatDateAdded(row.created_at),
    createdAt: row.created_at,
  };
}

function mapLeadRow(row) {
  const enquiryForDisplay = extractEnquiryForName(row);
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
    enquiryFor: enquiryForDisplay,
    enquiryForName: enquiryForDisplay,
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

async function lookupIdByName(table, idCol, nameCol, nameValue, checkDeleted = true) {
  const cleaned = cleanStr(nameValue);
  if (!cleaned) return null;
  const whereDeleted = checkDeleted ? 'AND is_deleted = 0' : '';
  const [rows] = await pool.query(
    `SELECT \`${idCol}\` AS id FROM \`${table}\` WHERE \`${nameCol}\` = ? ${whereDeleted} LIMIT 1`,
    [cleaned]
  );
  return rows.length > 0 ? rows[0].id : null;
}

async function resolveStatusMeta(statusName) {
  const cleaned = cleanStr(statusName);
  if (!cleaned) {
    return {
      statusId: null,
      statusName: null,
      isFollow: 0,
      color: '#007bff',
      statusTypeId: null,
      statusTypeName: null,
    };
  }
  const [rows] = await pool.query(
    `SELECT status_id, status_name, is_follow, color, status_type_id, status_type_name
     FROM status
     WHERE status_name = ? AND is_deleted = 0
     LIMIT 1`,
    [cleaned]
  );
  if (rows.length > 0) {
    const r = rows[0];
    return {
      statusId: r.status_id,
      statusName: r.status_name,
      isFollow: Number(r.is_follow) === 1 ? 1 : 0,
      color: r.color || '#007bff',
      statusTypeId: r.status_type_id ?? null,
      statusTypeName: r.status_type_name ?? null,
    };
  }
  return {
    statusId: null,
    statusName: cleaned,
    isFollow: 0,
    color: '#007bff',
    statusTypeId: null,
    statusTypeName: null,
  };
}

function buildLeadFilterConditions({
  search = '',
  status = '',
  priority = '',
  assignedTo = null,
} = {}) {
  const conditions = ['is_deleted = 0'];
  const params = [];

  const searchTerm = typeof search === 'string' ? search.trim() : '';
  if (searchTerm) {
    const like = `%${searchTerm}%`;
    conditions.push(
      '(lead_name LIKE ? OR phone LIKE ? OR email LIKE ? OR assigned_to_name LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  const statusTerm = typeof status === 'string' ? status.trim() : '';
  if (statusTerm) {
    conditions.push('status_name = ?');
    params.push(statusTerm);
  }

  const priorityTerm = typeof priority === 'string' ? priority.trim() : '';
  if (priorityTerm) {
    conditions.push('priority_name = ?');
    params.push(priorityTerm);
  }

  const assignedId = Number(assignedTo);
  if (Number.isInteger(assignedId) && assignedId > 0) {
    conditions.push('assigned_to = ?');
    params.push(assignedId);
  }

  return { conditions, params };
}

/**
 * Shared parameterized paginated query helper for Web (full) and Mobile (summary) lead lists.
 */
async function queryPaginatedLeads({
  page = 1,
  limit = 10,
  search = '',
  status = '',
  priority = '',
  assignedTo = null,
  columns = '*',
  mapper = mapLeadRow,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const { conditions, params } = buildLeadFilterConditions({
    search,
    status,
    priority,
    assignedTo,
  });

  const whereClause = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM leads WHERE ${whereClause}`,
    params
  );
  const total = Number(countRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT ${columns}
     FROM leads
     WHERE ${whereClause}
     ORDER BY lead_id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    items: rows.map(mapper),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * GET (paginated full list for Web) directly from leads table via parameterized SQL.
 */
async function getLeads(filters = {}) {
  return queryPaginatedLeads({
    ...filters,
    columns: '*',
    mapper: mapLeadRow,
  });
}

const CALENDAR_LEAD_COLUMNS = [
  'lead_id',
  'lead_name',
  'country_code',
  'phone',
  'status_name',
  'color',
  'assigned_to_name',
  'follow_up_date',
  'created_at',
].join(', ');

function mapCalendarLeadRow(row) {
  return {
    id: row.lead_id,
    leadName: row.lead_name || '',
    countryCode: row.country_code || '',
    phone: row.phone || '',
    statusName: row.status_name || '',
    color: row.color || '#000000',
    assignedToName: row.assigned_to_name || '',
    followUpDate: formatDateTimeInput(row.follow_up_date),
    dateAdded: formatDateAdded(row.created_at),
    createdAt: row.created_at,
  };
}

/**
 * GET all leads for a given calendar month (COALESCE(follow_up_date, created_at)).
 */
async function getCalendarLeads({
  year,
  month,
  search = '',
  status = '',
  priority = '',
  assignedTo = null,
} = {}) {
  const now = new Date();
  const safeYear = Number.isInteger(Number(year)) && Number(year) >= 1970 ? Number(year) : now.getFullYear();
  const rawMonth = Number(month);
  const safeMonth = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getMonth() + 1;

  const pad = (n) => String(n).padStart(2, '0');
  const startDate = `${safeYear}-${pad(safeMonth)}-01 00:00:00`;
  const nextYear = safeMonth === 12 ? safeYear + 1 : safeYear;
  const nextMonth = safeMonth === 12 ? 1 : safeMonth + 1;
  const endDate = `${nextYear}-${pad(nextMonth)}-01 00:00:00`;

  const { conditions, params } = buildLeadFilterConditions({
    search,
    status,
    priority,
    assignedTo,
  });

  conditions.push('COALESCE(follow_up_date, created_at) >= ?');
  conditions.push('COALESCE(follow_up_date, created_at) < ?');
  params.push(startDate, endDate);

  const [rows] = await pool.query(
    `SELECT ${CALENDAR_LEAD_COLUMNS}
     FROM leads
     WHERE ${conditions.join(' AND ')}
     ORDER BY COALESCE(follow_up_date, created_at) ASC, lead_id DESC`,
    params
  );

  return rows.map(mapCalendarLeadRow);
}

/**
 * GET (paginated lightweight summary list for Mobile) directly from leads table via parameterized SQL.
 */
async function getMobileLeads(filters = {}) {
  return queryPaginatedLeads({
    ...filters,
    columns: MOBILE_LEAD_COLUMNS,
    mapper: mapMobileLeadRow,
  });
}

/**
 * GET (single lead by primary key) directly from leads table.
 */
async function getLeadById(leadId) {
  const [rows] = await pool.query(
    `SELECT *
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
 * Resolve foreign key references for a lead save/update payload.
 */
async function resolveLeadRefs(payload) {
  const [
    assignedToId,
    companyId,
    branchId,
    departmentId,
    enquiryForId,
    priorityId,
    statusMeta,
    explicitStatusTypeId,
  ] = await Promise.all([
    payload.assignedTo ??
      lookupIdByName('users', 'user_id', 'user_name', payload.assignedToName),
    payload.companyId ??
      lookupIdByName('companies', 'company_id', 'company_name', payload.companyName),
    payload.branchId ??
      lookupIdByName('branches', 'branch_id', 'branch_name', payload.branchName),
    payload.departmentId ??
      lookupIdByName('departments', 'department_id', 'department_name', payload.departmentName),
    payload.enquiryForId ??
      lookupIdByName('enquiry_for', 'enquiry_for_id', 'enquiry_for_name', payload.enquiryForName),
    payload.priorityId ??
      lookupIdByName('priorities', 'priority_id', 'priority_name', payload.priorityName),
    resolveStatusMeta(payload.statusName),
    payload.statusTypeName
      ? lookupIdByName('status_types', 'status_type_id', 'status_type_name', payload.statusTypeName, false)
      : Promise.resolve(null),
  ]);

  const statusTypeId = explicitStatusTypeId ?? statusMeta.statusTypeId;
  const statusTypeName = cleanStr(payload.statusTypeName) ?? statusMeta.statusTypeName;
  const isFollow =
    typeof payload.isFollow === 'boolean'
      ? payload.isFollow
        ? 1
        : 0
      : statusMeta.isFollow;

  return {
    assignedToId,
    companyId,
    branchId,
    departmentId,
    enquiryForId,
    priorityId,
    statusId: statusMeta.statusId,
    statusName: statusMeta.statusName,
    color: cleanStr(payload.color) ?? statusMeta.color,
    statusTypeId,
    statusTypeName,
    isFollow,
  };
}

async function resolveCreator(payload) {
  const requestedId = Number(payload.createdByUserId);
  if (Number.isInteger(requestedId) && requestedId > 0) {
    const [rows] = await pool.query(
      'SELECT user_id, user_name FROM users WHERE user_id = ? AND is_deleted = 0 LIMIT 1',
      [requestedId]
    );
    if (rows.length > 0) {
      return {
        userId: rows[0].user_id,
        userName: cleanStr(payload.createdByUserName) || rows[0].user_name || 'Admin',
      };
    }
  }

  const [fallbackRows] = await pool.query(
    'SELECT user_id, user_name FROM users WHERE is_deleted = 0 ORDER BY (user_id = 1) DESC, user_id ASC LIMIT 1'
  );
  if (fallbackRows.length > 0) {
    return {
      userId: fallbackRows[0].user_id,
      userName: cleanStr(payload.createdByUserName) || fallbackRows[0].user_name || 'Admin',
    };
  }

  return {
    userId: 1,
    userName: cleanStr(payload.createdByUserName) || 'Admin',
  };
}

/**
 * CREATE lead directly via parameterized SQL.
 */
async function createLead(payload) {
  const [refs, creator, schema] = await Promise.all([
    resolveLeadRefs(payload),
    resolveCreator(payload),
    getLeadsSchemaFlags(),
  ]);
  const createdByUserId = creator.userId;
  const createdByUserName = creator.userName;

  const enquiryCols = [];
  const enquiryVals = [];
  if (schema.hasEnquiryForId && schema.hasEnquiryForName) {
    enquiryCols.push('enquiry_for_id', 'enquiry_for_name');
    enquiryVals.push(refs.enquiryForId, cleanStr(payload.enquiryForName));
  } else if (schema.hasEnquiryForJson) {
    enquiryCols.push('enquiry_for');
    enquiryVals.push(buildEnquiryForJson(refs.enquiryForId, payload.enquiryForName));
  }

  const enquiryPlaceholders = enquiryCols.map(() => '?').join(', ');
  const enquiryColSql = enquiryCols.length ? `${enquiryCols.join(', ')},` : '';
  const enquiryValPlaceholderSql = enquiryCols.length ? `${enquiryPlaceholders},` : '';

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
       ${enquiryColSql}
       status_id,
       status_name,
       is_follow,
       color,
       status_type_id,
       status_type_name,
       priority_id,
       priority_name,
       follow_up_count,
       follow_up_date,
       loss_reason,
       created_by_user_id,
       created_by_user_name,
       is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${enquiryValPlaceholderSql} ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, 0)`,
    [
      payload.leadName.trim(),
      cleanStr(payload.countryCode),
      cleanStr(payload.phone),
      cleanStr(payload.email),
      cleanStr(payload.address),
      refs.assignedToId,
      cleanStr(payload.assignedToName),
      cleanStr(payload.userList),
      refs.companyId,
      cleanStr(payload.companyName),
      refs.branchId,
      cleanStr(payload.branchName),
      refs.departmentId,
      cleanStr(payload.departmentName),
      ...enquiryVals,
      refs.statusId,
      refs.statusName,
      refs.isFollow,
      refs.color,
      refs.statusTypeId,
      refs.statusTypeName,
      refs.priorityId,
      cleanStr(payload.priorityName),
      normalizeDateTime(payload.followUpDate),
      cleanStr(payload.lossReason),
      createdByUserId,
      createdByUserName,
    ]
  );

  return getLeadById(result.insertId);
}

/**
 * UPDATE lead directly via parameterized SQL.
 */
async function updateLead(leadId, payload) {
  const existing = await getLeadById(leadId);
  if (!existing) {
    return null;
  }

  const [refs, schema] = await Promise.all([resolveLeadRefs(payload), getLeadsSchemaFlags()]);

  const enquirySetParts = [];
  const enquiryVals = [];
  if (schema.hasEnquiryForId && schema.hasEnquiryForName) {
    enquirySetParts.push('enquiry_for_id = ?', 'enquiry_for_name = ?');
    enquiryVals.push(refs.enquiryForId, cleanStr(payload.enquiryForName));
  } else if (schema.hasEnquiryForJson) {
    enquirySetParts.push('enquiry_for = ?');
    enquiryVals.push(buildEnquiryForJson(refs.enquiryForId, payload.enquiryForName));
  }
  const enquirySetSql = enquirySetParts.length ? `${enquirySetParts.join(', ')},` : '';

  await pool.query(
    `UPDATE leads
     SET lead_name = ?,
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
         ${enquirySetSql}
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
      payload.leadName.trim(),
      cleanStr(payload.countryCode),
      cleanStr(payload.phone),
      cleanStr(payload.email),
      cleanStr(payload.address),
      refs.assignedToId,
      cleanStr(payload.assignedToName),
      cleanStr(payload.userList),
      refs.companyId,
      cleanStr(payload.companyName),
      refs.branchId,
      cleanStr(payload.branchName),
      refs.departmentId,
      cleanStr(payload.departmentName),
      ...enquiryVals,
      refs.statusId,
      refs.statusName,
      refs.isFollow,
      refs.color,
      refs.statusTypeId,
      refs.statusTypeName,
      refs.priorityId,
      cleanStr(payload.priorityName),
      normalizeDateTime(payload.followUpDate),
      cleanStr(payload.lossReason),
      leadId,
    ]
  );

  return getLeadById(leadId);
}

/**
 * DELETE (soft delete) directly via parameterized SQL.
 */
async function deleteLead(leadId, { deletedById = null, deletedByName = null } = {}) {
  const safeDeletedById = Number(deletedById);
  const [result] = await pool.query(
    `UPDATE leads
     SET is_deleted = 1,
         deleted_byid = ?,
         deleted_byname = ?
     WHERE lead_id = ? AND is_deleted = 0`,
    [
      Number.isInteger(safeDeletedById) && safeDeletedById > 0 ? safeDeletedById : null,
      cleanStr(deletedByName),
      leadId,
    ]
  );
  return result.affectedRows > 0;
}

async function getCustomFieldsByEnquiries(efIds = [], isCreate = false) {
  const cleanIds = Array.isArray(efIds)
    ? efIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0)
    : [];
  if (cleanIds.length === 0) return [];

  const [results] = await pool.query('CALL lead_custom_fields_by_enquiries_get(?, ?)', [
    cleanIds.join(','),
    isCreate ? 1 : 0,
  ]);

  const rows = results[0] || [];
  const sectionMap = new Map();

  for (const r of rows) {
    if (!sectionMap.has(r.sectionId)) {
      sectionMap.set(r.sectionId, {
        sectionId: r.sectionId,
        sectionName: r.sectionName,
        sectionSortOrder: r.sectionSortOrder,
        fields: [],
      });
    }

    let options = [];
    if (r.optionsJson) {
      try {
        const parsed = typeof r.optionsJson === 'string' ? JSON.parse(r.optionsJson) : r.optionsJson;
        if (Array.isArray(parsed)) {
          options = parsed
            .filter((o) => o && o.optionId)
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
            .map((o) => ({
              optionId: Number(o.optionId),
              optionLabel: String(o.optionLabel || '').trim(),
              sortOrder: Number(o.sortOrder) || 0,
            }));
        }
      } catch {
        options = [];
      }
    }

    sectionMap.get(r.sectionId).fields.push({
      fieldId: r.fieldId,
      fieldName: r.fieldName,
      fieldLabel: r.fieldLabel,
      fieldType: r.fieldType,
      sortOrder: r.fieldSortOrder,
      isRequired: Boolean(r.isRequired),
      isDuplicateCheck: Boolean(r.isDuplicateCheck),
      isIndexed: Boolean(r.isIndexed),
      showInLead: Boolean(r.showInLead),
      options,
    });
  }

  return Array.from(sectionMap.values());
}

module.exports = {
  getLeads,
  getCalendarLeads,
  getMobileLeads,
  getLeadById,
  getLeadOptions,
  getCustomFieldsByEnquiries,
  createLead,
  updateLead,
  deleteLead,
};
