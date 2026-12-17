const { pool } = require('../../../../../db');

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

function formatDisplayDate(value) {
  if (!value) return '—';
  const trimmed = String(value).trim();
  if (!trimmed) return '—';
  const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  const dt = ymd
    ? new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]))
    : new Date(trimmed);
  if (Number.isNaN(dt.getTime())) return trimmed;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(dt.getDate()).padStart(2, '0');
  return `${day} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
}

function formatPhone(row) {
  const phone = String(row.phone || '').trim();
  if (!phone) return '—';
  const cc = String(row.country_code || '').trim();
  return cc ? `${cc} ${phone}` : phone;
}

/**
 * Fetches lightweight JSON data for Pending Follow-ups printing.
 * All HTML/PDF layout rendering is handled on the frontend via index.html.
 */
async function getPendingPrintPayload({ search = '', requestedBy = '' } = {}) {
  const conditions = [
    'l.is_deleted = 0',
    `(${EFFECTIVE_DATE_EXPR}) IS NOT NULL`,
    `(${EFFECTIVE_DATE_EXPR}) < CURDATE()`,
    `l.sale_completed_date IS NULL
     AND COALESCE(l.status_type_id, 0) <> 3
     AND LOWER(COALESCE(l.status_type_name, '')) <> 'completed'
     AND COALESCE(lf.status_type_id, 0) <> 3
     AND LOWER(COALESCE(lf.status_type_name, '')) <> 'completed'`,
  ];
  const params = [];

  const searchTerm = typeof search === 'string' ? search.trim() : '';
  if (searchTerm) {
    const like = `%${searchTerm}%`;
    conditions.push(
      '(l.lead_name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.assigned_to_name LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  const whereClause = conditions.join(' AND ');

  const [rows] = await pool.query(
    `SELECT
       l.lead_id,
       l.lead_name,
       l.country_code,
       l.phone,
       l.email,
       l.assigned_to_name,
       l.priority_name,
       l.status_name,
       l.status_type_name,
       l.color,
       l.created_at,
       (${EFFECTIVE_DATE_EXPR}) AS effective_follow_up_date
     ${REPORT_FROM_CLAUSE}
     WHERE ${whereClause}
     ORDER BY effective_follow_up_date ASC, l.lead_id DESC`,
    params
  );

  let companyName = 'Solaris CRM';
  let primaryColor = '#ea580c';
  try {
    const [[cfg]] = await pool.query(
      'SELECT company_name, primary_color FROM app_config WHERE is_active = 1 ORDER BY config_id ASC LIMIT 1'
    );
    if (cfg?.company_name) companyName = cfg.company_name;
    if (cfg?.primary_color && /^#[0-9a-f]{6}$/i.test(cfg.primary_color)) {
      primaryColor = cfg.primary_color;
    }
  } catch {
    // fallback to defaults
  }

  const items = rows.map((r, index) => ({
    index: index + 1,
    leadId: r.lead_id,
    leadName: r.lead_name || 'Unnamed Lead',
    phone: formatPhone(r),
    email: r.email || '',
    createdDate: formatDisplayDate(r.created_at),
    employee: r.assigned_to_name || '—',
    priority: r.priority_name || '—',
    statusName: r.status_name || '—',
    statusTypeName: r.status_type_name || '',
    statusColor: r.color || '#2563eb',
    followUpDate: formatDisplayDate(r.effective_follow_up_date),
  }));

  return {
    companyName,
    primaryColor,
    generatedAt: new Date().toLocaleString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    requestedBy,
    search: searchTerm,
    total: items.length,
    items,
  };
}

module.exports = {
  getPendingPrintPayload,
};
