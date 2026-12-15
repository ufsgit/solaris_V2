const { pool } = require('../../../../db');

const VALID_PERIODS = new Set(['7d', '30d', '90d', 'all']);

function normalizePeriod(period) {
  return VALID_PERIODS.has(period) ? period : '30d';
}

function getPeriodDays(period) {
  if (period === '7d') return 7;
  if (period === '30d') return 30;
  if (period === '90d') return 90;
  return null;
}

function buildLeadWhere({ period, search, viewInId, alias = 'l' }) {
  const clauses = [`${alias}.is_deleted = 0`];
  const params = [];

  const days = getPeriodDays(period);
  if (days !== null) {
    clauses.push(`${alias}.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`);
    params.push(days);
  }

  if (viewInId) {
    clauses.push(
      `EXISTS (SELECT 1 FROM status st_filter WHERE st_filter.status_id = ${alias}.status_id AND st_filter.view_in_id = ?)`
    );
    params.push(Number(viewInId));
  }

  if (search) {
    const like = `%${search}%`;
    clauses.push(
      `(${alias}.lead_name LIKE ? OR ${alias}.phone LIKE ? OR ${alias}.status_name LIKE ? OR ${alias}.branch_name LIKE ? OR ${alias}.department_name LIKE ? OR ${alias}.assigned_to_name LIKE ?)`
    );
    params.push(like, like, like, like, like, like);
  }

  return { whereSql: clauses.join(' AND '), params };
}

function buildFollowupWhere({ period, search, viewInId, alias = 'lf' }) {
  const clauses = ['1=1'];
  const params = [];

  const days = getPeriodDays(period);
  if (days !== null) {
    clauses.push(`${alias}.entry_date_time >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`);
    params.push(days);
  }

  if (viewInId) {
    clauses.push(
      `EXISTS (SELECT 1 FROM status st_filter WHERE st_filter.status_id = ${alias}.status_id AND st_filter.view_in_id = ?)`
    );
    params.push(Number(viewInId));
  }

  if (search) {
    const like = `%${search}%`;
    clauses.push(
      `(${alias}.lead_name LIKE ? OR ${alias}.phone LIKE ? OR ${alias}.status_name LIKE ? OR ${alias}.branch_name LIKE ? OR ${alias}.department_name LIKE ? OR ${alias}.by_user_name LIKE ? OR ${alias}.to_user_name LIKE ?)`
    );
    params.push(like, like, like, like, like, like, like);
  }

  return { whereSql: clauses.join(' AND '), params };
}

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortLabel(dateKey, granularity) {
  if (granularity === 'month') {
    const [y, m] = dateKey.split('-');
    const dt = new Date(Number(y), Number(m) - 1, 1);
    return dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  }
  const [y, m, d] = dateKey.split('-');
  const dt = new Date(Number(y), Number(m) - 1, Number(d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function buildDateBuckets(period) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (period === '7d') {
    const keys = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      keys.push(formatDateKey(d));
    }
    return { granularity: 'day', keys };
  }

  if (period === '30d') {
    const keys = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      keys.push(formatDateKey(d));
    }
    return { granularity: 'day', keys };
  }

  if (period === '90d') {
    const keys = [];
    for (let i = 12; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i * 7);
      const dayOfWeek = d.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      d.setDate(d.getDate() + diffToMonday);
      const key = formatDateKey(d);
      if (!keys.includes(key)) keys.push(key);
    }
    return { granularity: 'week', keys };
  }

  // 'all' -> last 12 months
  const keys = [];
  for (let i = 11; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    keys.push(`${y}-${m}`);
  }
  return { granularity: 'month', keys };
}

function bucketExpression(column, granularity) {
  if (granularity === 'month') {
    return `DATE_FORMAT(${column}, '%Y-%m')`;
  }
  if (granularity === 'week') {
    return `DATE_FORMAT(DATE_SUB(${column}, INTERVAL WEEKDAY(${column}) DAY), '%Y-%m-%d')`;
  }
  return `DATE_FORMAT(${column}, '%Y-%m-%d')`;
}

/**
 * Aggregates KPIs, counts, time-series, and breakdowns from
 * leads, lead_followups, status, status_types, and status_view_types.
 */
async function getDashboardSummary({
  period: rawPeriod = '30d',
  search = '',
  viewInId = null,
  followupPage = 1,
  followupPageSize = 8,
  statusPage = 1,
  statusPageSize = 8,
} = {}) {
  const period = normalizePeriod(rawPeriod);
  const trimmedSearch = typeof search === 'string' ? search.trim() : '';
  const parsedViewInId = viewInId ? Number(viewInId) : null;

  const leadFilter = buildLeadWhere({
    period,
    search: trimmedSearch,
    viewInId: parsedViewInId,
    alias: 'l',
  });
  const followupFilter = buildFollowupWhere({
    period,
    search: trimmedSearch,
    viewInId: parsedViewInId,
    alias: 'lf',
  });

  // 1. Lead KPIs
  const [leadKpiRows] = await pool.query(
    `SELECT
       COUNT(*) AS total_leads,
       SUM(CASE WHEN l.sale_won_date IS NULL AND l.sale_lost_date IS NULL THEN 1 ELSE 0 END) AS active_leads,
       SUM(CASE WHEN l.sale_won_date IS NOT NULL THEN 1 ELSE 0 END) AS won_leads,
       SUM(CASE WHEN l.sale_lost_date IS NOT NULL THEN 1 ELSE 0 END) AS lost_leads,
       SUM(CASE WHEN l.is_follow = 1 AND l.sale_won_date IS NULL AND l.sale_lost_date IS NULL THEN 1 ELSE 0 END) AS follow_enabled_leads,
       SUM(CASE WHEN l.follow_up_date IS NOT NULL AND l.follow_up_date < NOW() AND l.sale_won_date IS NULL AND l.sale_lost_date IS NULL THEN 1 ELSE 0 END) AS overdue_leads,
       COALESCE(ROUND(AVG(l.follow_up_count), 1), 0) AS avg_followups_per_lead,
       COALESCE(SUM(l.follow_up_count), 0) AS sum_lead_followup_count
     FROM leads l
     WHERE ${leadFilter.whereSql}`,
    leadFilter.params
  );

  // 2. Follow-up KPIs
  const [followupKpiRows] = await pool.query(
    `SELECT
       COUNT(*) AS total_followups,
       SUM(CASE WHEN lf.next_follow_up_date IS NOT NULL AND DATE(lf.next_follow_up_date) = CURDATE() THEN 1 ELSE 0 END) AS today_followups,
       SUM(CASE WHEN lf.next_follow_up_date IS NOT NULL AND lf.next_follow_up_date > NOW() THEN 1 ELSE 0 END) AS upcoming_followups,
       SUM(CASE WHEN lf.reminder_sent = 1 THEN 1 ELSE 0 END) AS reminders_sent,
       SUM(CASE WHEN lf.transfer_status_id IS NOT NULL THEN 1 ELSE 0 END) AS transferred_followups
     FROM lead_followups lf
     WHERE ${followupFilter.whereSql}`,
    followupFilter.params
  );

  // 3. Master table counts (status, status_types, status_view_types)
  const [masterCountRows] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM status WHERE is_deleted = 0) AS total_statuses,
       (SELECT COUNT(*) FROM status WHERE is_active = 1 AND is_deleted = 0) AS active_statuses,
       (SELECT COUNT(*) FROM status WHERE is_follow = 1 AND is_deleted = 0) AS follow_statuses,
       (SELECT COUNT(*) FROM status WHERE is_transfer = 1 AND is_deleted = 0) AS transfer_statuses,
       (SELECT COUNT(*) FROM status_types) AS total_status_types,
       (SELECT COUNT(*) FROM status_view_types) AS total_view_types`
  );

  // 4. Status breakdown (with lead counts and followup counts)
  const [statusRows] = await pool.query(
    `SELECT
       s.status_id,
       s.status_name,
       COALESCE(NULLIF(s.color, ''), '#3b82f6') AS color,
       s.sequence,
       s.is_follow,
       s.is_transfer,
       NULL AS trans_department_name,
       s.status_type_id,
       s.status_type_name,
       s.view_in_id,
       s.view_in_name,
       s.is_active,
       COALESCE(lc.lead_count, 0) AS lead_count,
       COALESCE(fc.followup_count, 0) AS followup_count
     FROM status s
     LEFT JOIN (
       SELECT l.status_id, COUNT(*) AS lead_count
       FROM leads l
       WHERE ${leadFilter.whereSql}
       GROUP BY l.status_id
     ) lc ON lc.status_id = s.status_id
     LEFT JOIN (
       SELECT lf.status_id, COUNT(*) AS followup_count
       FROM lead_followups lf
       WHERE ${followupFilter.whereSql}
       GROUP BY lf.status_id
     ) fc ON fc.status_id = s.status_id
     WHERE s.is_deleted = 0
     ORDER BY s.sequence ASC, lead_count DESC, s.status_id ASC`,
    [...leadFilter.params, ...followupFilter.params]
  );

  // 5. Status Types breakdown
  const [statusTypeRows] = await pool.query(
    `SELECT
       st.status_type_id,
       st.status_type_name,
       COUNT(DISTINCT s.status_id) AS status_count,
       COALESCE(lc.lead_count, 0) AS lead_count,
       COALESCE(fc.followup_count, 0) AS followup_count
     FROM status_types st
     LEFT JOIN status s ON s.status_type_id = st.status_type_id AND s.is_deleted = 0
     LEFT JOIN (
       SELECT l.status_type_id, COUNT(*) AS lead_count
       FROM leads l
       WHERE ${leadFilter.whereSql}
       GROUP BY l.status_type_id
     ) lc ON lc.status_type_id = st.status_type_id
     LEFT JOIN (
       SELECT lf.status_type_id, COUNT(*) AS followup_count
       FROM lead_followups lf
       WHERE ${followupFilter.whereSql}
       GROUP BY lf.status_type_id
     ) fc ON fc.status_type_id = st.status_type_id
     GROUP BY st.status_type_id, st.status_type_name, lc.lead_count, fc.followup_count
     ORDER BY st.status_type_id ASC`,
    [...leadFilter.params, ...followupFilter.params]
  );

  // 6. Status View Types breakdown
  const [viewTypeRows] = await pool.query(
    `SELECT
       svt.view_in_id,
       svt.view_in_name,
       COUNT(DISTINCT s.status_id) AS status_count,
       COALESCE(SUM(lc.lead_count), 0) AS lead_count,
       COALESCE(SUM(fc.followup_count), 0) AS followup_count
     FROM status_view_types svt
     LEFT JOIN status s ON s.view_in_id = svt.view_in_id AND s.is_deleted = 0
     LEFT JOIN (
       SELECT l.status_id, COUNT(*) AS lead_count
       FROM leads l
       WHERE ${leadFilter.whereSql}
       GROUP BY l.status_id
     ) lc ON lc.status_id = s.status_id
     LEFT JOIN (
       SELECT lf.status_id, COUNT(*) AS followup_count
       FROM lead_followups lf
       WHERE ${followupFilter.whereSql}
       GROUP BY lf.status_id
     ) fc ON fc.status_id = s.status_id
     GROUP BY svt.view_in_id, svt.view_in_name
     ORDER BY svt.view_in_id ASC`,
    [...leadFilter.params, ...followupFilter.params]
  );

  // 7. Time-series for line & stacked area charts
  const { granularity, keys } = buildDateBuckets(period);
  const leadBucket = bucketExpression('l.created_at', granularity);
  const wonBucket = bucketExpression('l.sale_won_date', granularity);
  const lostBucket = bucketExpression('l.sale_lost_date', granularity);
  const followupBucket = bucketExpression('lf.entry_date_time', granularity);

  const [leadTrendRows] = await pool.query(
    `SELECT ${leadBucket} AS bucket, COUNT(*) AS cnt
     FROM leads l
     WHERE ${leadFilter.whereSql}
     GROUP BY bucket
     ORDER BY bucket ASC`,
    leadFilter.params
  );

  const [wonTrendRows] = await pool.query(
    `SELECT ${wonBucket} AS bucket, COUNT(*) AS cnt
     FROM leads l
     WHERE ${leadFilter.whereSql} AND l.sale_won_date IS NOT NULL
     GROUP BY bucket
     ORDER BY bucket ASC`,
    leadFilter.params
  );

  const [lostTrendRows] = await pool.query(
    `SELECT ${lostBucket} AS bucket, COUNT(*) AS cnt
     FROM leads l
     WHERE ${leadFilter.whereSql} AND l.sale_lost_date IS NOT NULL
     GROUP BY bucket
     ORDER BY bucket ASC`,
    leadFilter.params
  );

  const [followupTrendRows] = await pool.query(
    `SELECT ${followupBucket} AS bucket, COUNT(*) AS cnt
     FROM lead_followups lf
     WHERE ${followupFilter.whereSql}
     GROUP BY bucket
     ORDER BY bucket ASC`,
    followupFilter.params
  );

  const toMap = (rows) => {
    const m = new Map();
    for (const r of rows) {
      if (r.bucket) m.set(String(r.bucket), Number(r.cnt) || 0);
    }
    return m;
  };

  const leadMap = toMap(leadTrendRows);
  const wonMap = toMap(wonTrendRows);
  const lostMap = toMap(lostTrendRows);
  const followupMap = toMap(followupTrendRows);

  const timeline = keys.map((key) => ({
    key,
    label: formatShortLabel(key, granularity),
    leads: leadMap.get(key) || 0,
    followups: followupMap.get(key) || 0,
    won: wonMap.get(key) || 0,
    lost: lostMap.get(key) || 0,
  }));

  // 8. Priority & Branch & Assignee counts from leads
  const [priorityRows] = await pool.query(
    `SELECT
       COALESCE(NULLIF(l.priority_name, ''), 'Unspecified') AS name,
       COUNT(*) AS lead_count
     FROM leads l
     WHERE ${leadFilter.whereSql}
     GROUP BY COALESCE(NULLIF(l.priority_name, ''), 'Unspecified')
     ORDER BY lead_count DESC
     LIMIT 6`,
    leadFilter.params
  );

  const [branchRows] = await pool.query(
    `SELECT
       COALESCE(NULLIF(l.branch_name, ''), 'Unassigned Branch') AS name,
       COUNT(*) AS lead_count,
       SUM(CASE WHEN l.sale_won_date IS NOT NULL THEN 1 ELSE 0 END) AS won_count
     FROM leads l
     WHERE ${leadFilter.whereSql}
     GROUP BY COALESCE(NULLIF(l.branch_name, ''), 'Unassigned Branch')
     ORDER BY lead_count DESC
     LIMIT 6`,
    leadFilter.params
  );

  const [assigneeRows] = await pool.query(
    `SELECT
       COALESCE(NULLIF(l.assigned_to_name, ''), 'Unassigned') AS name,
       COUNT(*) AS lead_count,
       SUM(CASE WHEN l.sale_won_date IS NOT NULL THEN 1 ELSE 0 END) AS won_count,
       COALESCE(SUM(l.follow_up_count), 0) AS followup_count
     FROM leads l
     WHERE ${leadFilter.whereSql}
     GROUP BY COALESCE(NULLIF(l.assigned_to_name, ''), 'Unassigned')
     ORDER BY lead_count DESC
     LIMIT 6`,
    leadFilter.params
  );

  // 9. Recent follow-up activity from lead_followups (server-side paginated)
  const safePage = Math.max(1, Number(followupPage) || 1);
  const safePageSize = Math.min(50, Math.max(1, Number(followupPageSize) || 8));
  const offset = (safePage - 1) * safePageSize;

  const [followupTotalRows] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM lead_followups lf
     WHERE ${followupFilter.whereSql}`,
    followupFilter.params
  );
  const followupTotal = Number(followupTotalRows[0]?.total) || 0;

  const [recentFollowups] = await pool.query(
    `SELECT
       lf.follow_up_id,
       lf.lead_id,
       COALESCE(NULLIF(lf.lead_name, ''), CONCAT('Lead #', lf.lead_id)) AS lead_name,
       lf.phone,
       lf.entry_date_time,
       lf.next_follow_up_date,
       lf.by_user_name,
       lf.to_user_name,
       COALESCE(NULLIF(lf.status_name, ''), 'Updated') AS status_name,
       COALESCE(NULLIF(lf.color, ''), '#3b82f6') AS color,
       lf.status_type_name,
       lf.branch_name,
       lf.department_name,
       lf.remarks,
       lf.reminder_sent,
       lf.transfer_status_name
     FROM lead_followups lf
     WHERE ${followupFilter.whereSql}
     ORDER BY lf.entry_date_time DESC, lf.follow_up_id DESC
     LIMIT ? OFFSET ?`,
    [...followupFilter.params, safePageSize, offset]
  );

  const lk = leadKpiRows[0] || {};
  const fk = followupKpiRows[0] || {};
  const mc = masterCountRows[0] || {};

  const totalLeads = Number(lk.total_leads) || 0;
  const activeLeads = Number(lk.active_leads) || 0;
  const wonLeads = Number(lk.won_leads) || 0;
  const lostLeads = Number(lk.lost_leads) || 0;
  const closedLeads = wonLeads + lostLeads;
  const winRate =
    closedLeads > 0
      ? Math.round((wonLeads / closedLeads) * 100)
      : totalLeads > 0
      ? Math.round((wonLeads / totalLeads) * 100)
      : 0;

  const safeStatusPage = Math.max(1, Number(statusPage) || 1);
  const safeStatusPageSize = Math.min(50, Math.max(1, Number(statusPageSize) || 8));
  const statusOffset = (safeStatusPage - 1) * safeStatusPageSize;
  const pagedStatusRows = statusRows.slice(statusOffset, statusOffset + safeStatusPageSize);

  return {
    period,
    granularity,
    kpis: {
      totalLeads,
      activeLeads,
      wonLeads,
      lostLeads,
      winRate,
      followEnabledLeads: Number(lk.follow_enabled_leads) || 0,
      overdueLeads: Number(lk.overdue_leads) || 0,
      avgFollowupsPerLead: Number(lk.avg_followups_per_lead) || 0,
      sumLeadFollowupCount: Number(lk.sum_lead_followup_count) || 0,
      totalFollowups: Number(fk.total_followups) || 0,
      todayFollowups: Number(fk.today_followups) || 0,
      upcomingFollowups: Number(fk.upcoming_followups) || 0,
      remindersSent: Number(fk.reminders_sent) || 0,
      transferredFollowups: Number(fk.transferred_followups) || 0,
      totalStatuses: Number(mc.total_statuses) || 0,
      activeStatuses: Number(mc.active_statuses) || 0,
      followStatuses: Number(mc.follow_statuses) || 0,
      transferStatuses: Number(mc.transfer_statuses) || 0,
      totalStatusTypes: Number(mc.total_status_types) || 0,
      totalViewTypes: Number(mc.total_view_types) || 0,
    },
    statuses: pagedStatusRows.map((r) => ({
      statusId: r.status_id,
      statusName: r.status_name,
      color: r.color,
      sequence: Number(r.sequence) || 0,
      isFollow: Boolean(r.is_follow),
      isTransfer: Boolean(r.is_transfer),
      transDepartmentName: r.trans_department_name,
      statusTypeId: r.status_type_id,
      statusTypeName: r.status_type_name,
      viewInId: r.view_in_id,
      viewInName: r.view_in_name,
      isActive: Boolean(r.is_active),
      leadCount: Number(r.lead_count) || 0,
      followupCount: Number(r.followup_count) || 0,
    })),
    statusTypes: statusTypeRows.map((r) => ({
      statusTypeId: r.status_type_id,
      statusTypeName: r.status_type_name,
      statusCount: Number(r.status_count) || 0,
      leadCount: Number(r.lead_count) || 0,
      followupCount: Number(r.followup_count) || 0,
    })),
    viewTypes: viewTypeRows.map((r) => ({
      viewInId: r.view_in_id,
      viewInName: r.view_in_name,
      statusCount: Number(r.status_count) || 0,
      leadCount: Number(r.lead_count) || 0,
      followupCount: Number(r.followup_count) || 0,
    })),
    timeline,
    priorities: priorityRows.map((r) => ({
      name: r.name,
      leadCount: Number(r.lead_count) || 0,
    })),
    branches: branchRows.map((r) => ({
      name: r.name,
      leadCount: Number(r.lead_count) || 0,
      wonCount: Number(r.won_count) || 0,
    })),
    assignees: assigneeRows.map((r) => ({
      name: r.name,
      leadCount: Number(r.lead_count) || 0,
      wonCount: Number(r.won_count) || 0,
      followupCount: Number(r.followup_count) || 0,
    })),
    recentFollowups: recentFollowups.map((r) => ({
      followUpId: r.follow_up_id,
      leadId: r.lead_id,
      leadName: r.lead_name,
      phone: r.phone,
      entryDateTime: r.entry_date_time,
      nextFollowUpDate: r.next_follow_up_date,
      byUserName: r.by_user_name,
      toUserName: r.to_user_name,
      statusName: r.status_name,
      color: r.color,
      statusTypeName: r.status_type_name,
      branchName: r.branch_name,
      departmentName: r.department_name,
      remarks: r.remarks,
      reminderSent: Boolean(r.reminder_sent),
      transferStatusName: r.transfer_status_name,
    })),
    followupPagination: {
      page: safePage,
      pageSize: safePageSize,
      total: followupTotal,
    },
    statusPagination: {
      page: safeStatusPage,
      pageSize: safeStatusPageSize,
      total: statusRows.length,
    },
  };
}

module.exports = { getDashboardSummary };
