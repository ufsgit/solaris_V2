const { pool } = require('../../../../db');

const VALID_REPORT_TYPES = new Set(['pending', 'today', 'upcoming']);

const EFFECTIVE_DATE_EXPR = `
  CASE
    WHEN lf.next_follow_up_date IS NOT NULL
      AND (l.follow_up_date IS NULL OR lf.entry_date_time >= l.updated_at)
    THEN DATE(lf.next_follow_up_date)
    ELSE DATE(l.follow_up_date)
  END
`.trim();

const REPORT_FROM_CLAUSE = `
  FROM leads l
  LEFT JOIN (
    SELECT
      lf1.lead_id,
      lf1.next_follow_up_date,
      lf1.entry_date_time,
      lf1.status_type_id,
      lf1.status_type_name
    FROM lead_followups lf1
    INNER JOIN (
      SELECT lead_id, MAX(follow_up_id) AS max_id
      FROM lead_followups
      GROUP BY lead_id
    ) latest ON latest.lead_id = lf1.lead_id AND latest.max_id = lf1.follow_up_id
  ) lf ON lf.lead_id = l.lead_id
`.trim();

function formatLocalDateOnly(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.slice(0, 10);
    }
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

function formatDateAdded(value) {
  if (!value) return '';
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return '';
  return `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}`;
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

function mapReportLeadRow(row) {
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
    statusId: row.status_id ?? undefined,
    statusName: row.status_name || '',
    isFollow: Boolean(row.is_follow),
    color: row.color || '#000000',
    statusTypeId: row.status_type_id ?? undefined,
    statusTypeName: row.status_type_name || '',
    priorityId: row.priority_id ?? undefined,
    priority: row.priority_name || '',
    priorityName: row.priority_name || '',
    followUpCount: Number(row.follow_up_count) || 0,
    followUpDate: formatLocalDateOnly(row.effective_follow_up_date ?? row.follow_up_date),
    lossReason: row.loss_reason || '',
    dateAdded: formatDateAdded(row.created_at),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function buildReportFilterConditions({
  type = 'pending',
  search = '',
  status = '',
  priority = '',
  assignedTo = null,
} = {}) {
  const conditions = [
    'l.is_deleted = 0',
    `(${EFFECTIVE_DATE_EXPR}) IS NOT NULL`,
  ];
  const params = [];

  if (type === 'pending') {
    conditions.push(`(${EFFECTIVE_DATE_EXPR}) < CURDATE()`);
    conditions.push(
      `l.sale_completed_date IS NULL
       AND COALESCE(l.status_type_id, 0) <> 3
       AND LOWER(COALESCE(l.status_type_name, '')) <> 'completed'
       AND COALESCE(lf.status_type_id, 0) <> 3
       AND LOWER(COALESCE(lf.status_type_name, '')) <> 'completed'`
    );
  } else if (type === 'today') {
    conditions.push(`(${EFFECTIVE_DATE_EXPR}) = CURDATE()`);
  } else if (type === 'upcoming') {
    conditions.push(`(${EFFECTIVE_DATE_EXPR}) > CURDATE()`);
  }

  const searchTerm = typeof search === 'string' ? search.trim() : '';
  if (searchTerm) {
    const like = `%${searchTerm}%`;
    conditions.push(
      '(l.lead_name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.assigned_to_name LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  const statusTerm = typeof status === 'string' ? status.trim() : '';
  if (statusTerm) {
    conditions.push('l.status_name = ?');
    params.push(statusTerm);
  }

  const priorityTerm = typeof priority === 'string' ? priority.trim() : '';
  if (priorityTerm) {
    conditions.push('l.priority_name = ?');
    params.push(priorityTerm);
  }

  const assignedId = Number(assignedTo);
  if (Number.isInteger(assignedId) && assignedId > 0) {
    conditions.push('l.assigned_to = ?');
    params.push(assignedId);
  }

  return { conditions, params };
}

/**
 * Fetches server-side paginated follow-up reports (pending, today, upcoming)
 * combining leads.follow_up_date with the latest lead_followups entry.
 */
async function getFollowupReport({
  type = 'pending',
  page = 1,
  limit = 15,
  search = '',
  status = '',
  priority = '',
  assignedTo = null,
} = {}) {
  const normalizedType = VALID_REPORT_TYPES.has(type) ? type : 'pending';
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 15));
  const offset = (safePage - 1) * safeLimit;

  const { conditions, params } = buildReportFilterConditions({
    type: normalizedType,
    search,
    status,
    priority,
    assignedTo,
  });

  const whereClause = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     ${REPORT_FROM_CLAUSE}
     WHERE ${whereClause}`,
    params
  );

  const total = Number(countRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT l.*, (${EFFECTIVE_DATE_EXPR}) AS effective_follow_up_date
     ${REPORT_FROM_CLAUSE}
     WHERE ${whereClause}
     ORDER BY effective_follow_up_date ASC, l.lead_id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    items: rows.map(mapReportLeadRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

module.exports = {
  VALID_REPORT_TYPES,
  getFollowupReport,
};
