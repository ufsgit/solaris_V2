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
  'enquiry_for_id',
  'enquiry_for_name',
  'status_id',
  'status_name',
  'is_follow',
  'color',
  'priority_id',
  'priority_name',
  'assigned_to',
  'assigned_to_name',
  'follow_up_date',
  'created_at',
].join(', ');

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
    sourceId: row.source_id ?? null,
    sourceName: row.source_name || '',
    address: row.address || '',
    assignedToId: row.assigned_to ?? null,
    assignedTo: row.assigned_to_name || '',
    assignedToName: row.assigned_to_name || '',
    userList: row.user_list || '',
    companyId: row.company_id ?? null,
    companyName: row.company_name || '',
    branchId: row.branch_id ?? null,
    branchName: row.branch_name || '',
    departmentId: row.department_id ?? null,
    departmentName: row.department_name || '',
    enquiryFor: enquiryForDisplay,
    enquiryForName: enquiryForDisplay,
    statusId: row.status_id ?? null,
    statusName: row.status_name || '',
    isFollow: Boolean(row.is_follow),
    color: row.color || '#000000',
    statusTypeId: row.status_type_id ?? null,
    statusTypeName: row.status_type_name || '',
    priorityId: row.priority_id ?? null,
    priority: row.priority_name || '',
    priorityName: row.priority_name || '',
    followUpCount: Number(row.follow_up_count) || 0,
    followUpDate: formatDateTimeInput(row.follow_up_date),
    saleWonDate: formatDateTimeInput(row.sale_won_date),
    saleWonByName: row.sale_won_by_name || '',
    saleLostDate: formatDateTimeInput(row.sale_lost_date),
    saleLostByName: row.sale_lost_by_name || '',
    remarks: row.remarks || '',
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
    conditions.push('(lead_name LIKE ? OR phone LIKE ?)');
    params.push(like, like);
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
    items: typeof mapper === 'function' ? rows.map(mapper) : rows,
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
  const result = await queryPaginatedLeads({
    ...filters,
    columns: '*',
    mapper: mapLeadRow,
  });

  if (result.items.length > 0) {
    const leadIds = result.items.map((item) => item.id);
    const [convRows] = await pool.query(
      `WITH ranked AS (
         SELECT
           lead_id,
           conversation_id,
           channel,
           SUM(unread_count) OVER (PARTITION BY lead_id) AS total_unread,
           ROW_NUMBER() OVER (
             PARTITION BY lead_id
             ORDER BY last_message_at DESC, conversation_id DESC
           ) AS rn
         FROM conversations
         WHERE lead_id IN (?)
       )
       SELECT lead_id, total_unread, conversation_id, channel
       FROM ranked
       WHERE rn = 1`,
      [leadIds]
    );

    const chatByLead = new Map();
    for (const row of convRows) {
      chatByLead.set(Number(row.lead_id), {
        unreadCount: Number(row.total_unread || 0),
        latestConversationId: Number(row.conversation_id) || null,
        latestChannel: row.channel || null,
      });
    }

    result.items = result.items.map((item) => {
      const chat = chatByLead.get(item.id);
      return {
        ...item,
        unreadCount: chat ? chat.unreadCount : 0,
        latestConversationId: chat ? chat.latestConversationId : null,
        latestChannel: chat ? chat.latestChannel : null,
      };
    });
  }

  return result;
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
async function mobileLeadsList(filters = {}) {
  return queryPaginatedLeads({
    ...filters,
    columns: MOBILE_LEAD_COLUMNS,
    mapper: null,
  });
}

const BUILTIN_LEAD_FIELD_NAMES = new Set([
  'lead_name',
  'country_code',
  'phone',
  'email',
  'source_name',
  'address',
  'priority_name',
]);

function formatCustomFieldDate(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value.trim())) {
    return value.trim().slice(0, 10);
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

async function resolveEnquiryItemsForLead(row, leadEnquiryRows) {
  if (Array.isArray(leadEnquiryRows) && leadEnquiryRows.length > 0) {
    return leadEnquiryRows
      .filter((r) => r.enquiry_for_id || r.enquiry_for_name)
      .map((r) => ({
        id: Number(r.enquiry_for_id) || 0,
        name: String(r.enquiry_for_name || '').trim(),
      }));
  }

  // Fallback for legacy rows where enquiry_for JSON or comma-separated name was stored
  const names = extractEnquiryForName(row)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (names.length === 0) return [];

  const [efRows] = await pool.query(
    'SELECT enquiry_for_id, enquiry_for_name FROM enquiry_for WHERE is_deleted = 0'
  );
  const byLowerName = new Map(
    efRows.map((e) => [String(e.enquiry_for_name || '').trim().toLowerCase(), e])
  );

  return names.map((name) => {
    const match = byLowerName.get(name.toLowerCase());
    return {
      id: match ? Number(match.enquiry_for_id) : 0,
      name: match ? match.enquiry_for_name : name,
    };
  });
}

/**
 * GET (single lead by primary key) directly from leads table, including
 * enquiry_for mappings, country_id, and dynamic custom_fields values.
 */
async function getLeadById(leadId) {
  const [rows] = await pool.query(
    `SELECT *
     FROM leads
     WHERE lead_id = ? AND is_deleted = 0
     LIMIT 1`,
    [leadId]
  );
  if (rows.length === 0) return null;

  const row = rows[0];
  const mapped = mapLeadRow(row);

  const [
    [leadEnquiryRows],
    [cfRows],
    [countryRows],
  ] = await Promise.all([
    pool.query(
      `SELECT enquiry_for_id, enquiry_for_name
       FROM lead_enquire_for
       WHERE lead_id = ? AND is_deleted = 0
       ORDER BY lead_enquire_id ASC`,
      [leadId]
    ),
    pool.query(
      'SELECT field_name, field_type FROM custom_fields WHERE is_deleted = 0 AND is_active = 1'
    ),
    row.country_code
      ? pool.query(
          'SELECT country_id FROM countries WHERE phone_code = ? AND is_deleted = 0 LIMIT 1',
          [row.country_code]
        )
      : Promise.resolve([[]]),
  ]);

  const enquiryForItems = await resolveEnquiryItemsForLead(row, leadEnquiryRows);
  const customFields = {};
  for (const cf of cfRows) {
    if (BUILTIN_LEAD_FIELD_NAMES.has(cf.field_name)) continue;
    if (!Object.prototype.hasOwnProperty.call(row, cf.field_name)) continue;
    const rawVal = row[cf.field_name];
    if (rawVal === null || rawVal === undefined) continue;
    customFields[cf.field_name] =
      cf.field_type === 'date' ? formatCustomFieldDate(rawVal) : rawVal;
  }

  return {
    ...mapped,
    countryId: countryRows[0]?.country_id ?? null,
    enquiryForItems,
    enquiryFor: mapped.enquiryFor || enquiryForItems.map((i) => i.name).join(', '),
    enquiryForName: mapped.enquiryForName || enquiryForItems.map((i) => i.name).join(', '),
    customFields,
  };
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
    sourceId,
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
    payload.sourceId ??
      lookupIdByName('lead_source', 'source_id', 'source_name', payload.sourceName),
    resolveStatusMeta(payload.statusName),
    payload.statusTypeName
      ? lookupIdByName('status_types', 'status_type_id', 'status_type_name', payload.statusTypeName, false)
      : Promise.resolve(null),
  ]);

  let resolvedBranchId = branchId;
  let resolvedBranchName = cleanStr(payload.branchName);
  let resolvedCompanyId = companyId;
  let resolvedCompanyName = cleanStr(payload.companyName);

  if (departmentId && !resolvedBranchId) {
    const [[deptRow]] = await pool.query(
      'SELECT branch_id, branch_name FROM departments WHERE department_id = ? AND is_deleted = 0 LIMIT 1',
      [departmentId]
    );
    if (deptRow) {
      resolvedBranchId = deptRow.branch_id ?? null;
      resolvedBranchName = resolvedBranchName || cleanStr(deptRow.branch_name);
    }
  }

  if (resolvedBranchId && !resolvedCompanyId) {
    const [[branchRow]] = await pool.query(
      'SELECT company_id, company_name FROM branches WHERE branch_id = ? AND is_deleted = 0 LIMIT 1',
      [resolvedBranchId]
    );
    if (branchRow) {
      resolvedCompanyId = branchRow.company_id ?? null;
      resolvedCompanyName = resolvedCompanyName || cleanStr(branchRow.company_name);
    }
  }

  const statusTypeId = explicitStatusTypeId ?? statusMeta.statusTypeId;
  const statusTypeName = cleanStr(payload.statusTypeName) ?? statusMeta.statusTypeName;
  const isFollow = statusMeta.isFollow;

  return {
    assignedToId,
    companyId: resolvedCompanyId,
    companyName: resolvedCompanyName,
    branchId: resolvedBranchId,
    branchName: resolvedBranchName,
    departmentId,
    enquiryForId,
    priorityId,
    sourceId,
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

async function resolveCustomFieldValues(customFields) {
  if (!customFields || typeof customFields !== 'object') {
    return { cols: [], vals: [] };
  }
  const [rows] = await pool.query(
    'SELECT field_id, field_name, field_type FROM custom_fields WHERE is_deleted = 0 AND is_active = 1'
  );
  const fieldMap = new Map(rows.map((r) => [r.field_name, r]));
  const optionTypes = new Set(['dropdown', 'radio', 'multiselect', 'checkbox']);

  const [optRows] = await pool.query(
    'SELECT option_id, field_id, option_label FROM custom_field_options WHERE is_deleted = 0'
  );
  const optionsByField = new Map();
  for (const o of optRows) {
    if (!optionsByField.has(o.field_id)) optionsByField.set(o.field_id, []);
    optionsByField.get(o.field_id).push(o);
  }

  const cols = [];
  const vals = [];
  for (const [key, val] of Object.entries(customFields)) {
    const meta = fieldMap.get(key);
    if (!meta) continue;

    const strVal = Array.isArray(val) ? val.join(', ') : val === '' || val === undefined ? null : val;
    cols.push(`\`${key}\``);
    vals.push(strVal);

    if (optionTypes.has(meta.field_type)) {
      const opts = optionsByField.get(meta.field_id) || [];
      let optionIdVal = null;
      if (strVal !== null && strVal !== undefined) {
        if (meta.field_type === 'multiselect' || meta.field_type === 'checkbox') {
          const labels = String(strVal).split(',').map((s) => s.trim()).filter(Boolean);
          const matchedIds = labels
            .map((lbl) => opts.find((o) => o.option_label === lbl)?.option_id)
            .filter((id) => id != null);
          optionIdVal = matchedIds.length ? matchedIds.join(', ') : null;
        } else {
          const match = opts.find((o) => o.option_label === String(strVal).trim());
          optionIdVal = match ? match.option_id : null;
        }
      }
      cols.push(`\`${key}_option_id\``);
      vals.push(optionIdVal);
    }
  }
  return { cols, vals };
}

async function syncLeadEnquiryFor(leadId, leadName, phone, enquiryForItems, fallbackId, fallbackName) {
  await pool.query('UPDATE lead_enquire_for SET is_deleted = 1 WHERE lead_id = ? AND is_deleted = 0', [
    leadId,
  ]);

  const items = Array.isArray(enquiryForItems) && enquiryForItems.length > 0
    ? enquiryForItems
        .map((item) => ({
          id: Number(item?.id),
          name: cleanStr(item?.name ?? item?.label),
        }))
        .filter((item) => Number.isInteger(item.id) && item.id > 0 && item.name)
    : fallbackId && fallbackName
    ? [{ id: Number(fallbackId), name: cleanStr(fallbackName) }]
    : [];

  if (items.length === 0) return;

  const placeholders = items.map(() => '(?, ?, ?, ?, ?, 0)').join(', ');
  const values = items.flatMap((item) => [
    leadId,
    cleanStr(leadName) || '',
    cleanStr(phone),
    item.id,
    item.name,
  ]);

  await pool.query(
    `INSERT INTO lead_enquire_for (lead_id, lead_name, phone, enquiry_for_id, enquiry_for_name, is_deleted)
     VALUES ${placeholders}`,
    values
  );
}

function buildSalesStatusUpdate(statusTypeId, statusTypeName, actorId, actorName) {
  const cols = [];
  const vals = [];
  const id = Number(statusTypeId) || 0;

  if (id === 1) {
    cols.push('sale_won_date = NOW()', 'sale_won_by_id = ?', 'sale_won_by_name = ?');
    vals.push(actorId, actorName);
    cols.push('current_sale_status = ?', 'current_sale_status_by_id = ?', 'current_sale_status_by_name = ?');
    vals.push('1', actorId, actorName);
  } else if (id === 2) {
    cols.push('sale_lost_date = NOW()', 'sale_lost_by_id = ?', 'sale_lost_by_name = ?');
    vals.push(actorId, actorName);
    cols.push('current_sale_status = ?', 'current_sale_status_by_id = ?', 'current_sale_status_by_name = ?');
    vals.push('2', actorId, actorName);
  } else if (id === 3) {
    cols.push('sale_completed_date = NOW()', 'sale_completed_by_id = ?', 'sale_completed_by_name = ?');
    vals.push(actorId, actorName);
    cols.push('current_sale_status = ?', 'current_sale_status_by_id = ?', 'current_sale_status_by_name = ?');
    vals.push('3', actorId, actorName);
  } else {
    cols.push('current_sale_status = ?', 'current_sale_status_by_id = ?', 'current_sale_status_by_name = ?');
    vals.push('0', actorId, actorName);
  }

  return { cols, vals };
}

async function validateDynamicLeadFields(payload, excludeLeadId = null) {
  const phone = cleanStr(payload.phone);
  if (!phone || !/^\d{10}$/.test(phone)) {
    const err = new Error('Phone number must be 10 digits.');
    err.statusCode = 400;
    throw err;
  }

  const [cfRows] = await pool.query(
    'SELECT field_name, field_label, is_required, is_duplicate_check, show_in_lead FROM custom_fields WHERE is_deleted = 0 AND is_active = 1'
  );
  const efIds = [];
  if (payload.enquiryForId) {
    efIds.push(Number(payload.enquiryForId));
  } else if (Array.isArray(payload.enquiryForItems)) {
    for (const item of payload.enquiryForItems) {
      const id = Number(item?.id);
      if (Number.isInteger(id) && id > 0) efIds.push(id);
    }
  }
  let scopedRequiredNames = null;
  if (efIds.length > 0) {
    const sections = await getCustomFieldsByEnquiries(efIds, !excludeLeadId);
    scopedRequiredNames = new Set(
      sections.flatMap((s) => (s.fields || []).filter((f) => f.isRequired).map((f) => f.fieldName))
    );
  }
  const customMap = payload.customFields && typeof payload.customFields === 'object' ? payload.customFields : {};
  const systemValues = {
    lead_name: cleanStr(payload.leadName),
    country_code: cleanStr(payload.countryCode),
    phone,
    email: cleanStr(payload.email),
    source_name: cleanStr(payload.sourceName),
    address: cleanStr(payload.address),
    priority_name: cleanStr(payload.priorityName),
  };

  for (const cf of cfRows) {
    const rawVal = Object.prototype.hasOwnProperty.call(systemValues, cf.field_name)
      ? systemValues[cf.field_name]
      : customMap[cf.field_name];
    const strVal = Array.isArray(rawVal)
      ? rawVal.join(', ').trim()
      : rawVal === null || rawVal === undefined
      ? ''
      : String(rawVal).trim();

    const isRequiredForLead = scopedRequiredNames
      ? scopedRequiredNames.has(cf.field_name)
      : Number(cf.show_in_lead ?? 1) === 1 && Number(cf.is_required) === 1;

    if (isRequiredForLead && !strVal) {
      const err = new Error(`${cf.field_label} is required.`);
      err.statusCode = 400;
      throw err;
    }

    if (Number(cf.is_duplicate_check) === 1 && strVal) {
      const sql = excludeLeadId
        ? `SELECT lead_id FROM leads WHERE \`${cf.field_name}\` = ? AND is_deleted = 0 AND lead_id <> ? LIMIT 1`
        : `SELECT lead_id FROM leads WHERE \`${cf.field_name}\` = ? AND is_deleted = 0 LIMIT 1`;
      const params = excludeLeadId ? [strVal, Number(excludeLeadId)] : [strVal];
      const [dupRows] = await pool.query(sql, params);
      if (dupRows.length > 0) {
        const err = new Error(`${cf.field_label} already exists.`);
        err.statusCode = 409;
        throw err;
      }
    }
  }
}

/**
 * CREATE lead directly via parameterized SQL.
 */
async function createLead(payload) {
  await validateDynamicLeadFields(payload, null);
  const [refs, creator, schema, custom] = await Promise.all([
    resolveLeadRefs(payload),
    resolveCreator(payload),
    getLeadsSchemaFlags(),
    resolveCustomFieldValues(payload.customFields),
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
    enquiryVals.push(
      Array.isArray(payload.enquiryForItems) && payload.enquiryForItems.length > 0
        ? JSON.stringify(
            payload.enquiryForItems
              .map((i) => ({ id: Number(i?.id), name: cleanStr(i?.name ?? i?.label) }))
              .filter((i) => Number.isInteger(i.id) && i.id > 0 && i.name)
          )
        : buildEnquiryForJson(refs.enquiryForId, payload.enquiryForName)
    );
  }

  const extraCols = [...enquiryCols, ...custom.cols];
  const extraVals = [...enquiryVals, ...custom.vals];
  const extraPlaceholders = extraCols.map(() => '?').join(', ');
  const extraColSql = extraCols.length ? `${extraCols.join(', ')},` : '';
  const extraValPlaceholderSql = extraCols.length ? `${extraPlaceholders},` : '';

  const isLoss = /loss/i.test(refs.statusTypeName || '') || Number(refs.statusTypeId) === 2;
  const followUpDateOnly = payload.followUpDate ? String(payload.followUpDate).slice(0, 10) : null;
  if (followUpDateOnly) {
    const now = new Date();
    const todayDateOnly = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    if (followUpDateOnly < todayDateOnly) {
      const err = new Error('Follow-up date cannot be before the lead created date.');
      err.statusCode = 400;
      throw err;
    }
  }
  const salesUpdate = buildSalesStatusUpdate(
    refs.statusTypeId,
    refs.statusTypeName,
    createdByUserId,
    createdByUserName
  );
  const salesInsertCols = salesUpdate.cols.map((c) => c.split('=')[0].trim());
  const salesInsertPlaceholders = salesUpdate.cols.map((c) => (c.includes('NOW()') ? 'NOW()' : '?'));
  const salesColSql = salesInsertCols.length ? `${salesInsertCols.join(', ')},` : '';
  const salesValPlaceholderSql = salesInsertPlaceholders.length ? `${salesInsertPlaceholders.join(', ')},` : '';

  const [result] = await pool.query(
    `INSERT INTO leads (
       lead_name,
       country_code,
       phone,
       email,
       source_id,
       source_name,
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
       ${extraColSql}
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
       remarks,
       loss_reason,
       ${salesColSql}
       created_by_user_id,
       created_by_user_name,
       is_deleted
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${extraValPlaceholderSql} ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ${salesValPlaceholderSql} ?, ?, 0)`,
    [
      payload.leadName.trim(),
      cleanStr(payload.countryCode),
      cleanStr(payload.phone),
      cleanStr(payload.email),
      refs.sourceId,
      cleanStr(payload.sourceName),
      cleanStr(payload.address),
      refs.assignedToId ?? createdByUserId,
      (refs.assignedToId ? cleanStr(payload.assignedToName) : null) ?? createdByUserName,
      Array.from(
        new Set(
          [createdByUserId, refs.assignedToId].filter((id) => Number.isInteger(Number(id)) && Number(id) > 0)
        )
      ).join(', ') || null,
      refs.companyId,
      refs.companyName,
      refs.branchId,
      refs.branchName,
      refs.departmentId,
      cleanStr(payload.departmentName),
      ...extraVals,
      refs.statusId,
      refs.statusName,
      refs.isFollow,
      refs.color,
      refs.statusTypeId,
      refs.statusTypeName,
      refs.priorityId,
      cleanStr(payload.priorityName),
      followUpDateOnly,
      cleanStr(payload.remarks),
      isLoss ? cleanStr(payload.lossReason ?? payload.remarks) : null,
      ...salesUpdate.vals,
      createdByUserId,
      createdByUserName,
    ]
  );

  await syncLeadEnquiryFor(
    result.insertId,
    payload.leadName.trim(),
    payload.phone,
    payload.enquiryForItems,
    refs.enquiryForId,
    payload.enquiryForName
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

  await validateDynamicLeadFields(payload, leadId);

  const [refs, schema, custom] = await Promise.all([
    resolveLeadRefs(payload),
    getLeadsSchemaFlags(),
    resolveCustomFieldValues(payload.customFields),
  ]);

  const enquirySetParts = [];
  const enquiryVals = [];
  if (schema.hasEnquiryForId && schema.hasEnquiryForName) {
    enquirySetParts.push('enquiry_for_id = ?', 'enquiry_for_name = ?');
    enquiryVals.push(refs.enquiryForId, cleanStr(payload.enquiryForName));
  } else if (schema.hasEnquiryForJson) {
    enquirySetParts.push('enquiry_for = ?');
    enquiryVals.push(
      Array.isArray(payload.enquiryForItems) && payload.enquiryForItems.length > 0
        ? JSON.stringify(
            payload.enquiryForItems
              .map((i) => ({ id: Number(i?.id), name: cleanStr(i?.name ?? i?.label) }))
              .filter((i) => Number.isInteger(i.id) && i.id > 0 && i.name)
          )
        : buildEnquiryForJson(refs.enquiryForId, payload.enquiryForName)
    );
  }
  const customSetParts = custom.cols.map((c) => `${c} = ?`);
  const extraSetParts = [...enquirySetParts, ...customSetParts];
  const extraVals = [...enquiryVals, ...custom.vals];
  const extraSetSql = extraSetParts.length ? `${extraSetParts.join(', ')},` : '';

  const isLoss = /loss/i.test(refs.statusTypeName || '') || Number(refs.statusTypeId) === 2;
  const followUpDateOnly = payload.followUpDate ? String(payload.followUpDate).slice(0, 10) : null;
  if (followUpDateOnly && existing.createdAt) {
    const createdDt = existing.createdAt instanceof Date ? existing.createdAt : new Date(existing.createdAt);
    if (!Number.isNaN(createdDt.getTime())) {
      const createdDateOnly = `${createdDt.getFullYear()}-${String(createdDt.getMonth() + 1).padStart(2, '0')}-${String(createdDt.getDate()).padStart(2, '0')}`;
      if (followUpDateOnly < createdDateOnly) {
        const err = new Error('Follow-up date cannot be before the lead created date.');
        err.statusCode = 400;
        throw err;
      }
    }
  }
  const actor = await resolveCreator(payload);
  const salesUpdate = buildSalesStatusUpdate(
    refs.statusTypeId,
    refs.statusTypeName,
    actor.userId,
    actor.userName
  );
  const salesSetSql = salesUpdate.cols.length ? `, ${salesUpdate.cols.join(', ')}` : '';

  await pool.query(
    `UPDATE leads
     SET lead_name = ?,
         country_code = ?,
         phone = ?,
         email = ?,
         source_id = ?,
         source_name = ?,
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
         ${extraSetSql}
         status_id = ?,
         status_name = ?,
         is_follow = ?,
         color = ?,
         status_type_id = ?,
         status_type_name = ?,
         priority_id = ?,
         priority_name = ?,
         follow_up_date = ?,
         remarks = ?,
         loss_reason = ?${salesSetSql}
     WHERE lead_id = ? AND is_deleted = 0`,
    [
      payload.leadName.trim(),
      cleanStr(payload.countryCode),
      cleanStr(payload.phone),
      cleanStr(payload.email),
      refs.sourceId,
      cleanStr(payload.sourceName),
      cleanStr(payload.address),
      refs.assignedToId ?? createdByUserId,
      (refs.assignedToId ? cleanStr(payload.assignedToName) : null) ?? createdByUserName,
      Array.from(
        new Set(
          [actor.userId, refs.assignedToId].filter((id) => Number.isInteger(Number(id)) && Number(id) > 0)
        )
      ).join(', ') || null,
      refs.companyId,
      refs.companyName,
      refs.branchId,
      refs.branchName,
      refs.departmentId,
      cleanStr(payload.departmentName),
      ...extraVals,
      refs.statusId,
      refs.statusName,
      refs.isFollow,
      refs.color,
      refs.statusTypeId,
      refs.statusTypeName,
      refs.priorityId,
      cleanStr(payload.priorityName),
      followUpDateOnly,
      cleanStr(payload.remarks),
      isLoss ? cleanStr(payload.lossReason ?? payload.remarks) : null,
      ...salesUpdate.vals,
      leadId,
    ]
  );

  await syncLeadEnquiryFor(
    leadId,
    payload.leadName.trim(),
    payload.phone,
    payload.enquiryForItems,
    refs.enquiryForId,
    payload.enquiryForName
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
  mobileLeadsList,
  getMobileLeads: mobileLeadsList,
  getLeadById,
  getLeadOptions,
  getCustomFieldsByEnquiries,
  createLead,
  updateLead,
  deleteLead,
};
