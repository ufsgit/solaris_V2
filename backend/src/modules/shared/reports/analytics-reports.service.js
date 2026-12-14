const { pool } = require('../../../../db');

const VALID_PERIODS = new Set(['today', 'this_month', 'last_month', 'custom', '7d', '30d', '90d', 'ytd', 'all']);

const IS_WON_EXPR = `(
  l.sale_won_date IS NOT NULL
  OR COALESCE(l.status_type_id, 0) = 1
  OR LOWER(COALESCE(l.status_type_name, '')) = 'won'
)`;

const IS_COMPLETED_EXPR = `(
  NOT ${IS_WON_EXPR}
  AND (
    l.sale_completed_date IS NOT NULL
    OR COALESCE(l.status_type_id, 0) = 3
    OR LOWER(COALESCE(l.status_type_name, '')) = 'completed'
  )
)`;

const IS_LOST_EXPR = `(
  NOT ${IS_WON_EXPR}
  AND NOT ${IS_COMPLETED_EXPR}
  AND (
    l.sale_lost_date IS NOT NULL
    OR COALESCE(l.status_type_id, 0) = 2
    OR LOWER(COALESCE(l.status_type_name, '')) IN ('loss', 'lost')
  )
)`;

const IS_OPEN_EXPR = `(
  NOT ${IS_WON_EXPR}
  AND NOT ${IS_COMPLETED_EXPR}
  AND NOT ${IS_LOST_EXPR}
)`;

function normalizePeriod(raw) {
  const val = String(raw || 'all').trim().toLowerCase();
  return VALID_PERIODS.has(val) ? val : 'all';
}

function sanitizeDateOnly(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : null;
}

function buildCreatedDateClauses({ period = 'all', fromDate = null, toDate = null, alias = 'l' } = {}) {
  const clauses = [`${alias}.is_deleted = 0`];
  const params = [];

  const cleanFrom = sanitizeDateOnly(fromDate);
  const cleanTo = sanitizeDateOnly(toDate);

  if (cleanFrom || cleanTo) {
    if (cleanFrom) {
      clauses.push(`DATE(${alias}.created_at) >= ?`);
      params.push(cleanFrom);
    }
    if (cleanTo) {
      clauses.push(`DATE(${alias}.created_at) <= ?`);
      params.push(cleanTo);
    }
    return { clauses, params, whereSql: clauses.join(' AND ') };
  }

  const norm = normalizePeriod(period);
  if (norm === 'today') {
    clauses.push(`DATE(${alias}.created_at) = CURDATE()`);
  } else if (norm === 'this_month') {
    clauses.push(
      `YEAR(${alias}.created_at) = YEAR(CURDATE()) AND MONTH(${alias}.created_at) = MONTH(CURDATE())`
    );
  } else if (norm === 'last_month') {
    clauses.push(
      `YEAR(${alias}.created_at) = YEAR(DATE_SUB(CURDATE(), INTERVAL 1 MONTH)) AND MONTH(${alias}.created_at) = MONTH(DATE_SUB(CURDATE(), INTERVAL 1 MONTH))`
    );
  } else if (norm === '7d') {
    clauses.push(`${alias}.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)`);
  } else if (norm === '30d') {
    clauses.push(`${alias}.created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)`);
  } else if (norm === '90d') {
    clauses.push(`${alias}.created_at >= DATE_SUB(CURDATE(), INTERVAL 89 DAY)`);
  } else if (norm === 'ytd') {
    clauses.push(`YEAR(${alias}.created_at) = YEAR(CURDATE())`);
  }

  return { clauses, params, whereSql: clauses.join(' AND ') };
}

function formatIsoDate(value) {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value.trim())) {
    return value.trim().slice(0, 10);
  }
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return null;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatReadableDate(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return String(dateStr);
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return String(dateStr);
  return dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
}

function formatShortDay(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).slice(0, 10).split('-');
  if (parts.length !== 3) return String(dateStr);
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return String(dateStr);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function pct(part, whole) {
  const p = Number(part) || 0;
  const w = Number(whole) || 0;
  if (w <= 0) return 0;
  return Number(((p / w) * 100).toFixed(1));
}

/* ============================================================================
   1. SOURCE REPORT ANALYTICS (WITH SERVER-SIDE PAGINATION)
   ============================================================================ */
async function getSourceAnalytics({
  period = 'all',
  fromDate = null,
  toDate = null,
  search = '',
  sort = 'volume',
  page = 1,
  limit = 6,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 6));
  const offset = (safePage - 1) * safeLimit;
  const dateFilter = buildCreatedDateClauses({ period, fromDate, toDate, alias: 'l' });

  // Global KPIs across leads in date window
  const [[globalRow]] = await pool.query(
    `SELECT
       COUNT(*) AS total_leads,
       COALESCE(SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END), 0) AS active_leads,
       COALESCE(SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END), 0) AS won_leads,
       COALESCE(SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END), 0) AS completed_leads,
       COALESCE(SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END), 0) AS lost_leads,
       COALESCE(SUM(l.follow_up_count), 0) AS total_followups,
       COALESCE(ROUND(AVG(l.follow_up_count), 1), 0) AS avg_followups
     FROM leads l
     WHERE ${dateFilter.whereSql}`,
    dateFilter.params
  );

  const [[masterSourceCountRow]] = await pool.query(
    `SELECT COUNT(*) AS configured_sources FROM lead_source WHERE is_deleted = 0`
  );

  // Unified source dataset (combines configured lead_source rows + uncategorized/ad-hoc lead sources)
  const unifiedSourceCte = `
    SELECT
      src.source_key,
      src.source_id,
      src.source_name,
      src.is_active,
      src.total_leads,
      src.active_leads,
      src.won_leads,
      src.completed_leads,
      src.lost_leads,
      src.total_followups,
      src.avg_followups,
      src.last_created_at,
      src.top_creator_name,
      CASE
        WHEN src.total_leads > 0
        THEN ROUND(((src.won_leads + src.completed_leads) / src.total_leads) * 100, 1)
        ELSE 0
      END AS conversion_rate
    FROM (
      SELECT
        CONVERT(CAST(ls.source_id AS CHAR(64)) USING utf8mb4) COLLATE utf8mb4_unicode_ci AS source_key,
        ls.source_id AS source_id,
        CONVERT(ls.source_name USING utf8mb4) COLLATE utf8mb4_unicode_ci AS source_name,
        ls.is_active AS is_active,
        COALESCE(agg.total_leads, 0) AS total_leads,
        COALESCE(agg.active_leads, 0) AS active_leads,
        COALESCE(agg.won_leads, 0) AS won_leads,
        COALESCE(agg.completed_leads, 0) AS completed_leads,
        COALESCE(agg.lost_leads, 0) AS lost_leads,
        COALESCE(agg.total_followups, 0) AS total_followups,
        COALESCE(agg.avg_followups, 0) AS avg_followups,
        agg.last_created_at AS last_created_at,
        CONVERT(agg.top_creator_name USING utf8mb4) COLLATE utf8mb4_unicode_ci AS top_creator_name
      FROM lead_source ls
      LEFT JOIN (
        SELECT
          l.source_id,
          COUNT(*) AS total_leads,
          SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END) AS active_leads,
          SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END) AS won_leads,
          SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END) AS completed_leads,
          SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END) AS lost_leads,
          SUM(l.follow_up_count) AS total_followups,
          ROUND(AVG(l.follow_up_count), 1) AS avg_followups,
          MAX(l.created_at) AS last_created_at,
          SUBSTRING_INDEX(GROUP_CONCAT(l.created_by_user_name ORDER BY l.created_at DESC SEPARATOR '||'), '||', 1) AS top_creator_name
        FROM leads l
        WHERE ${dateFilter.whereSql} AND l.source_id IS NOT NULL
        GROUP BY l.source_id
      ) agg ON agg.source_id = ls.source_id
      WHERE ls.is_deleted = 0

      UNION ALL

      SELECT
        CONVERT(
          CASE
            WHEN COALESCE(TRIM(l.source_name), '') = '' THEN 'uncategorized'
            ELSE CONCAT('name:', TRIM(l.source_name))
          END USING utf8mb4
        ) COLLATE utf8mb4_unicode_ci AS source_key,
        NULL AS source_id,
        CONVERT(
          CASE
            WHEN COALESCE(TRIM(l.source_name), '') = '' THEN 'Direct / Unspecified'
            ELSE TRIM(l.source_name)
          END USING utf8mb4
        ) COLLATE utf8mb4_unicode_ci AS source_name,
        1 AS is_active,
        COUNT(*) AS total_leads,
        SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END) AS active_leads,
        SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END) AS won_leads,
        SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END) AS completed_leads,
        SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END) AS lost_leads,
        SUM(l.follow_up_count) AS total_followups,
        ROUND(AVG(l.follow_up_count), 1) AS avg_followups,
        MAX(l.created_at) AS last_created_at,
        CONVERT(
          SUBSTRING_INDEX(GROUP_CONCAT(l.created_by_user_name ORDER BY l.created_at DESC SEPARATOR '||'), '||', 1)
          USING utf8mb4
        ) COLLATE utf8mb4_unicode_ci AS top_creator_name
      FROM leads l
      WHERE ${dateFilter.whereSql}
        AND (l.source_id IS NULL OR NOT EXISTS (
          SELECT 1 FROM lead_source ls2 WHERE ls2.source_id = l.source_id AND ls2.is_deleted = 0
        ))
      GROUP BY source_key, source_name
    ) src
  `;

  const cteParams = [...dateFilter.params, ...dateFilter.params];

  // Fetch all sources for charts & KPIs
  const [allSources] = await pool.query(
    `${unifiedSourceCte}
     ORDER BY src.total_leads DESC, conversion_rate DESC, src.source_name ASC`,
    cteParams
  );

  const totalLeads = Number(globalRow?.total_leads ?? 0);
  const activeLeads = Number(globalRow?.active_leads ?? 0);
  const wonLeads = Number(globalRow?.won_leads ?? 0);
  const completedLeads = Number(globalRow?.completed_leads ?? 0);
  const lostLeads = Number(globalRow?.lost_leads ?? 0);
  const positiveOutcomes = wonLeads + completedLeads;

  const populatedSources = allSources.filter((s) => Number(s.total_leads) > 0);
  const topSource = populatedSources[0] || allSources[0] || null;
  const bestConverting =
    [...populatedSources].sort(
      (a, b) => Number(b.conversion_rate) - Number(a.conversion_rate) || Number(b.total_leads) - Number(a.total_leads)
    )[0] || null;

  const mapSourceItem = (row) => {
    const count = Number(row.total_leads) || 0;
    const active = Number(row.active_leads) || 0;
    const won = Number(row.won_leads) || 0;
    const completed = Number(row.completed_leads) || 0;
    const lost = Number(row.lost_leads) || 0;
    const sharePct = pct(count, totalLeads);
    const winRate = Number(row.conversion_rate) || 0;
    const avgFollowups = Number(row.avg_followups) || 0;

    let insightText = 'Configured source awaiting initial lead intake in this period.';
    if (count > 0) {
      const outcomeBit =
        won + completed > 0
          ? `${won + completed} converted (${winRate}%)`
          : `${active} active in pipeline`;
      insightText = `Captured ${count} lead${count === 1 ? '' : 's'} (${sharePct}% share) · ${outcomeBit} · ${avgFollowups} avg follow-ups.`;
    }

    return {
      sourceKey: row.source_key,
      sourceId: row.source_id ?? null,
      sourceName: row.source_name,
      isActive: Boolean(row.is_active),
      totalLeads: count,
      activeLeads: active,
      wonLeads: won,
      completedLeads: completed,
      lostLeads: lost,
      sharePct,
      winRate,
      totalFollowups: Number(row.total_followups) || 0,
      avgFollowups,
      topCreatorName: row.top_creator_name || '—',
      lastCreatedAt: row.last_created_at || null,
      insightText,
    };
  };

  // Server-side filtered & paginated Source Intelligence Cards
  const searchTerm = typeof search === 'string' ? search.trim() : '';
  const cardWhere = searchTerm ? `WHERE src.source_name LIKE ?` : '';
  const cardParams = searchTerm ? [...cteParams, `%${searchTerm}%`] : [...cteParams];

  let orderBySql = 'src.total_leads DESC, src.source_name ASC';
  if (sort === 'winRate') {
    orderBySql = 'conversion_rate DESC, src.total_leads DESC, src.source_name ASC';
  } else if (sort === 'followups') {
    orderBySql = 'src.avg_followups DESC, src.total_leads DESC, src.source_name ASC';
  } else if (sort === 'recent') {
    orderBySql = 'src.last_created_at DESC, src.total_leads DESC';
  }

  const [[countCardRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM (${unifiedSourceCte}) counted ${
      searchTerm ? 'WHERE counted.source_name LIKE ?' : ''
    }`,
    cardParams
  );

  const totalCards = Number(countCardRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCards / safeLimit));

  const [pagedRows] = await pool.query(
    `${unifiedSourceCte}
     ${cardWhere}
     ORDER BY ${orderBySql}
     LIMIT ? OFFSET ?`,
    [...cardParams, safeLimit, offset]
  );

  // Acquisition Timeline across created_at (last 14 active dates in window for crisp multi-channel stream)
  const [timelineRows] = await pool.query(
    `SELECT
       DATE_FORMAT(l.created_at, '%Y-%m-%d') AS date_key,
       CASE
         WHEN l.source_id IS NOT NULL AND COALESCE(TRIM(l.source_name), '') <> '' THEN TRIM(l.source_name)
         WHEN COALESCE(TRIM(l.source_name), '') <> '' THEN TRIM(l.source_name)
         ELSE 'Direct / Unspecified'
       END AS channel_name,
       COUNT(*) AS lead_count
     FROM leads l
     WHERE ${dateFilter.whereSql}
     GROUP BY
       DATE_FORMAT(l.created_at, '%Y-%m-%d'),
       CASE
         WHEN l.source_id IS NOT NULL AND COALESCE(TRIM(l.source_name), '') <> '' THEN TRIM(l.source_name)
         WHEN COALESCE(TRIM(l.source_name), '') <> '' THEN TRIM(l.source_name)
         ELSE 'Direct / Unspecified'
       END
     ORDER BY date_key ASC`,
    dateFilter.params
  );

  const topChannelNames = (populatedSources.length > 0 ? populatedSources : allSources)
    .slice(0, 4)
    .map((s) => s.source_name);

  const dateMap = new Map();
  for (const r of timelineRows) {
    if (!dateMap.has(r.date_key)) {
      dateMap.set(r.date_key, { date: r.date_key, label: formatShortDay(r.date_key), total: 0, breakdown: {} });
    }
    const entry = dateMap.get(r.date_key);
    const cnt = Number(r.lead_count) || 0;
    entry.total += cnt;
    entry.breakdown[r.channel_name] = (entry.breakdown[r.channel_name] || 0) + cnt;
  }

  const timeline = Array.from(dateMap.values())
    .slice(-18)
    .map((pt) => ({
      date: pt.date,
      label: pt.label,
      total: pt.total,
      channels: topChannelNames.map((name) => ({
        name,
        count: pt.breakdown[name] || 0,
      })),
    }));

  const chartSources = (populatedSources.length > 0 ? populatedSources : allSources)
    .slice(0, 10)
    .map(mapSourceItem);

  const topShare = topSource ? pct(topSource.total_leads, totalLeads) : 0;
  const narrative =
    totalLeads === 0
      ? 'No leads were recorded in this timeframe. Switch the time horizon or start capturing leads across your acquisition channels.'
      : `${populatedSources.length} active acquisition channel${
          populatedSources.length === 1 ? '' : 's'
        } generated ${totalLeads} lead${totalLeads === 1 ? '' : 's'}. "${
          topSource?.source_name || 'Direct'
        }" leads intake at ${topShare}% (${topSource?.total_leads || 0} leads), while ${activeLeads} lead${
          activeLeads === 1 ? ' remains' : 's remain'
        } actively engaged with an average of ${Number(globalRow?.avg_followups || 0)} follow-ups per lead.`;

  return {
    kpis: {
      totalLeads,
      activeLeads,
      wonLeads,
      completedLeads,
      lostLeads,
      winRate: pct(positiveOutcomes, totalLeads),
      configuredSources: Number(masterSourceCountRow?.configured_sources ?? allSources.length),
      activeSourcesCount: populatedSources.length,
      totalFollowups: Number(globalRow?.total_followups ?? 0),
      avgFollowups: Number(globalRow?.avg_followups ?? 0),
      topSourceName: topSource?.source_name || '—',
      topSourceKey: topSource?.source_key || null,
      topSourceCount: Number(topSource?.total_leads ?? 0),
      topSourceShare: topShare,
      bestConvertingName: bestConverting?.source_name || '—',
      bestConvertingRate: Number(bestConverting?.conversion_rate ?? 0),
      bestConvertingCount: Number(bestConverting?.total_leads ?? 0),
    },
    narrative,
    topChannelNames,
    chartSources,
    timeline,
    items: pagedRows.map(mapSourceItem),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: totalCards,
      totalPages,
    },
  };
}

/* ============================================================================
   2. LEAD CREATION REPORT (CREATED_AT DATE + USER ANALYTICS + SERVER PAGINATION)
   ============================================================================ */
async function getLeadCreationAnalytics({
  period = 'all',
  fromDate = null,
  toDate = null,
  search = '',
  sort = 'created',
  page = 1,
  limit = 6,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 6));
  const offset = (safePage - 1) * safeLimit;
  const dateFilter = buildCreatedDateClauses({ period, fromDate, toDate, alias: 'l' });

  // 1. Global Creation KPIs from leads.created_at
  const [[globalRow]] = await pool.query(
    `SELECT
       COUNT(*) AS total_created,
       COUNT(DISTINCT l.created_by_user_id) AS active_creators,
       COUNT(DISTINCT DATE(l.created_at)) AS active_days,
       COALESCE(SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END), 0) AS active_leads,
       COALESCE(SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END), 0) AS won_leads,
       COALESCE(SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END), 0) AS completed_leads,
       COALESCE(SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END), 0) AS lost_leads,
       COALESCE(SUM(l.follow_up_count), 0) AS total_followups,
       COALESCE(ROUND(AVG(l.follow_up_count), 1), 0) AS avg_followups,
       MIN(l.created_at) AS earliest_created_at,
       MAX(l.created_at) AS latest_created_at
     FROM leads l
     WHERE ${dateFilter.whereSql}`,
    dateFilter.params
  );

  const [[teamCountRow]] = await pool.query(
    `SELECT COUNT(*) AS total_users FROM users WHERE is_deleted = 0`
  );

  // 2. Daily Creation Date Series (grouped by DATE(leads.created_at))
  const [dateRows] = await pool.query(
    `SELECT
       DATE_FORMAT(l.created_at, '%Y-%m-%d') AS created_date,
       COUNT(*) AS total_count,
       SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END) AS active_count,
       SUM(CASE WHEN ${IS_WON_EXPR} OR ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END) AS converted_count,
       SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END) AS lost_count,
       COUNT(DISTINCT l.created_by_user_id) AS creators_on_day,
       SUBSTRING_INDEX(
         GROUP_CONCAT(l.created_by_user_name ORDER BY l.lead_id DESC SEPARATOR '||'),
         '||',
         1
       ) AS sample_creator
     FROM leads l
     WHERE ${dateFilter.whereSql}
     GROUP BY DATE_FORMAT(l.created_at, '%Y-%m-%d')
     ORDER BY created_date ASC`,
    dateFilter.params
  );

  let peakDay = null;
  for (const r of dateRows) {
    if (!peakDay || Number(r.total_count) > Number(peakDay.total_count)) {
      peakDay = r;
    }
  }

  // 3. Weekday x Time-of-Day Rhythm Heatmap from leads.created_at
  // DAYOFWEEK: 1=Sun, 2=Mon .. 7=Sat -> convert to 0=Mon .. 6=Sun
  const [rhythmRows] = await pool.query(
    `SELECT
       MOD(DAYOFWEEK(l.created_at) + 5, 7) AS weekday_idx,
       CASE
         WHEN HOUR(l.created_at) BETWEEN 6 AND 11 THEN 0
         WHEN HOUR(l.created_at) BETWEEN 12 AND 16 THEN 1
         WHEN HOUR(l.created_at) BETWEEN 17 AND 20 THEN 2
         ELSE 3
       END AS slot_idx,
       COUNT(*) AS lead_count
     FROM leads l
     WHERE ${dateFilter.whereSql}
     GROUP BY
       MOD(DAYOFWEEK(l.created_at) + 5, 7),
       CASE
         WHEN HOUR(l.created_at) BETWEEN 6 AND 11 THEN 0
         WHEN HOUR(l.created_at) BETWEEN 12 AND 16 THEN 1
         WHEN HOUR(l.created_at) BETWEEN 17 AND 20 THEN 2
         ELSE 3
       END`,
    dateFilter.params
  );

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const slots = ['Morning (6–11h)', 'Afternoon (12–16h)', 'Evening (17–20h)', 'Night (21–5h)'];
  const matrix = Array.from({ length: 4 }, (_, sIdx) => ({
    slotIndex: sIdx,
    slotLabel: slots[sIdx],
    days: weekdays.map((day, dIdx) => ({
      weekdayIndex: dIdx,
      weekdayLabel: day,
      count: 0,
    })),
  }));

  let maxCellCount = 0;
  for (const cell of rhythmRows) {
    const s = Number(cell.slot_idx);
    const d = Number(cell.weekday_idx);
    const c = Number(cell.lead_count) || 0;
    if (matrix[s] && matrix[s].days[d]) {
      matrix[s].days[d].count = c;
      if (c > maxCellCount) maxCellCount = c;
    }
  }

  // 4. Unified Creator Dataset (Users + any creator IDs on leads)
  const creatorDatasetSql = `
    SELECT
      cr.user_id,
      cr.user_name,
      cr.branch_name,
      cr.department_name,
      cr.role_name,
      cr.work_status_name,
      cr.work_status_color,
      cr.created_count,
      cr.active_count,
      cr.won_count,
      cr.completed_count,
      cr.lost_count,
      cr.followups_count,
      cr.avg_followups,
      cr.active_days,
      cr.first_created_at,
      cr.last_created_at,
      cr.top_source_name,
      cr.top_status_name,
      CASE
        WHEN cr.created_count > 0
        THEN ROUND(((cr.won_count + cr.completed_count) / cr.created_count) * 100, 1)
        ELSE 0
      END AS conversion_rate
    FROM (
      SELECT
        u.user_id,
        u.user_name,
        u.branch_name,
        u.department_name,
        COALESCE(NULLIF(u.role_name, ''), u.user_type_name, 'Staff') AS role_name,
        u.work_status_name,
        u.work_status_color,
        COALESCE(agg.created_count, 0) AS created_count,
        COALESCE(agg.active_count, 0) AS active_count,
        COALESCE(agg.won_count, 0) AS won_count,
        COALESCE(agg.completed_count, 0) AS completed_count,
        COALESCE(agg.lost_count, 0) AS lost_count,
        COALESCE(agg.followups_count, 0) AS followups_count,
        COALESCE(agg.avg_followups, 0) AS avg_followups,
        COALESCE(agg.active_days, 0) AS active_days,
        agg.first_created_at,
        agg.last_created_at,
        agg.top_source_name,
        agg.top_status_name
      FROM users u
      LEFT JOIN (
        SELECT
          l.created_by_user_id,
          COUNT(*) AS created_count,
          SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END) AS active_count,
          SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END) AS won_count,
          SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END) AS completed_count,
          SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END) AS lost_count,
          SUM(l.follow_up_count) AS followups_count,
          ROUND(AVG(l.follow_up_count), 1) AS avg_followups,
          COUNT(DISTINCT DATE(l.created_at)) AS active_days,
          MIN(l.created_at) AS first_created_at,
          MAX(l.created_at) AS last_created_at,
          SUBSTRING_INDEX(
            GROUP_CONCAT(NULLIF(TRIM(l.source_name), '') ORDER BY l.created_at DESC SEPARATOR '||'),
            '||',
            1
          ) AS top_source_name,
          SUBSTRING_INDEX(
            GROUP_CONCAT(NULLIF(TRIM(l.status_name), '') ORDER BY l.created_at DESC SEPARATOR '||'),
            '||',
            1
          ) AS top_status_name
        FROM leads l
        WHERE ${dateFilter.whereSql}
        GROUP BY l.created_by_user_id
      ) agg ON agg.created_by_user_id = u.user_id
      WHERE u.is_deleted = 0
    ) cr
  `;

  // Top creators for Concentric Orbital Activity Rings
  const [topCreatorRows] = await pool.query(
    `${creatorDatasetSql}
     ORDER BY cr.created_count DESC, conversion_rate DESC, cr.user_name ASC
     LIMIT 6`,
    dateFilter.params
  );

  // Server-side filtered & paginated User Dossier Cards
  const searchTerm = typeof search === 'string' ? search.trim() : '';
  const searchWhere = searchTerm
    ? `WHERE (cr.user_name LIKE ? OR cr.branch_name LIKE ? OR cr.department_name LIKE ? OR cr.role_name LIKE ?)`
    : '';
  const searchParams = searchTerm
    ? [
        ...dateFilter.params,
        `%${searchTerm}%`,
        `%${searchTerm}%`,
        `%${searchTerm}%`,
        `%${searchTerm}%`,
      ]
    : [...dateFilter.params];

  let orderBySql = 'cr.created_count DESC, cr.last_created_at DESC, cr.user_name ASC';
  if (sort === 'won') {
    orderBySql = '(cr.won_count + cr.completed_count) DESC, cr.created_count DESC, cr.user_name ASC';
  } else if (sort === 'followups') {
    orderBySql = 'cr.followups_count DESC, cr.created_count DESC, cr.user_name ASC';
  } else if (sort === 'recent') {
    orderBySql = 'cr.last_created_at DESC, cr.created_count DESC, cr.user_name ASC';
  }

  const [[countCreatorsRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM (${creatorDatasetSql}) cr ${searchWhere}`,
    searchParams
  );

  const totalCreatorCards = Number(countCreatorsRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCreatorCards / safeLimit));

  const [pagedCreatorRows] = await pool.query(
    `${creatorDatasetSql}
     ${searchWhere}
     ORDER BY ${orderBySql}
     LIMIT ? OFFSET ?`,
    [...searchParams, safeLimit, offset]
  );

  // Fetch per-user daily creation counts for paged users to draw authentic 7-point mini sparklines
  const pagedUserIds = pagedCreatorRows.map((u) => Number(u.user_id)).filter((id) => id > 0);
  const sparklineByUser = new Map();

  if (pagedUserIds.length > 0 && dateRows.length > 0) {
    const recentDateKeys = dateRows.slice(-7).map((r) => r.created_date);
    const placeholders = pagedUserIds.map(() => '?').join(',');
    const [userDayRows] = await pool.query(
      `SELECT
         l.created_by_user_id AS user_id,
         DATE_FORMAT(l.created_at, '%Y-%m-%d') AS created_date,
         COUNT(*) AS cnt
       FROM leads l
       WHERE ${dateFilter.whereSql}
         AND l.created_by_user_id IN (${placeholders})
       GROUP BY l.created_by_user_id, DATE_FORMAT(l.created_at, '%Y-%m-%d')`,
      [...dateFilter.params, ...pagedUserIds]
    );

    const lookup = new Map();
    for (const r of userDayRows) {
      lookup.set(`${r.user_id}:${r.created_date}`, Number(r.cnt) || 0);
    }
    for (const uid of pagedUserIds) {
      sparklineByUser.set(
        uid,
        recentDateKeys.map((dk) => lookup.get(`${uid}:${dk}`) || 0)
      );
    }
  }

  const totalCreated = Number(globalRow?.total_created ?? 0);
  const activeCreators = Number(globalRow?.active_creators ?? 0);
  const activeDays = Math.max(1, Number(globalRow?.active_days ?? 1));
  const dailyVelocity = totalCreated > 0 ? Number((totalCreated / activeDays).toFixed(1)) : 0;

  const mapCreatorRow = (row) => {
    const createdCount = Number(row.created_count) || 0;
    const activeCount = Number(row.active_count) || 0;
    const wonCount = Number(row.won_count) || 0;
    const completedCount = Number(row.completed_count) || 0;
    const lostCount = Number(row.lost_count) || 0;
    const followupsCount = Number(row.followups_count) || 0;
    const avgFollowups = Number(row.avg_followups) || 0;
    const sharePct = pct(createdCount, totalCreated);
    const userDays = Number(row.active_days) || 0;
    const lastDateStr = formatIsoDate(row.last_created_at);

    let insightText = 'No leads created by this team member during the selected date window.';
    if (createdCount > 0) {
      const channelNote = row.top_source_name ? ` · Top source: ${row.top_source_name}` : '';
      const outcomeNote =
        wonCount + completedCount > 0
          ? `${wonCount + completedCount} converted, ${activeCount} active`
          : `${activeCount} active, ${lostCount} lost`;
      insightText = `Created ${createdCount} lead${createdCount === 1 ? '' : 's'} across ${userDays} day${
        userDays === 1 ? '' : 's'
      } (last ${formatReadableDate(lastDateStr)}) · ${outcomeNote}${channelNote}.`;
    }

    return {
      userId: Number(row.user_id),
      userName: row.user_name,
      branchName: row.branch_name || '—',
      departmentName: row.department_name || '—',
      roleName: row.role_name || 'Staff',
      workStatusName: row.work_status_name || 'Working',
      workStatusColor: row.work_status_color || '#22c55e',
      createdCount,
      sharePct,
      activeCount,
      wonCount,
      completedCount,
      lostCount,
      conversionRate: Number(row.conversion_rate) || 0,
      followupsCount,
      avgFollowups,
      activeDays: userDays,
      firstCreatedAt: row.first_created_at || null,
      lastCreatedAt: row.last_created_at || null,
      topSourceName: row.top_source_name || 'Direct',
      topStatusName: row.top_status_name || '—',
      sparkline: sparklineByUser.get(Number(row.user_id)) || [0, 0, 0, 0, 0, 0, createdCount],
      insightText,
    };
  };

  const topCreator = topCreatorRows[0] || null;
  const topCreatorCount = Number(topCreator?.created_count ?? 0);
  const topCreatorShare = pct(topCreatorCount, totalCreated);

  const narrative =
    totalCreated === 0
      ? 'No lead creation events match the selected created_at date range. Adjust the date range or period preset to inspect historical intake.'
      : `${activeCreators} contributor${activeCreators === 1 ? '' : 's'} created ${totalCreated} lead${
          totalCreated === 1 ? '' : 's'
        } across ${Number(globalRow?.active_days ?? 0)} active day${
          Number(globalRow?.active_days ?? 0) === 1 ? '' : 's'
        } (${dailyVelocity} leads/active day). ${
          topCreator && topCreatorCount > 0
            ? `${topCreator.user_name} led creation with ${topCreatorCount} leads (${topCreatorShare}% of intake)`
            : 'Creation was distributed across the team'
        }${
          peakDay
            ? `, peaking on ${formatReadableDate(peakDay.created_date)} with ${peakDay.total_count} leads.`
            : '.'
        }`;

  return {
    kpis: {
      totalLeadsCreated: totalCreated,
      activeCreatorsCount: activeCreators,
      totalTeamUsers: Number(teamCountRow?.total_users ?? 0),
      avgLeadsPerCreator: activeCreators > 0 ? Number((totalCreated / activeCreators).toFixed(1)) : 0,
      dailyVelocity,
      activeDaysCount: Number(globalRow?.active_days ?? 0),
      peakDate: peakDay?.created_date || null,
      peakDateLabel: peakDay ? formatReadableDate(peakDay.created_date) : '—',
      peakDateCount: Number(peakDay?.total_count ?? 0),
      topCreatorId: topCreator ? Number(topCreator.user_id) : null,
      topCreatorName: topCreator && topCreatorCount > 0 ? topCreator.user_name : '—',
      topCreatorCount,
      topCreatorShare,
      activeLeads: Number(globalRow?.active_leads ?? 0),
      wonLeads: Number(globalRow?.won_leads ?? 0),
      completedLeads: Number(globalRow?.completed_leads ?? 0),
      lostLeads: Number(globalRow?.lost_leads ?? 0),
      totalFollowups: Number(globalRow?.total_followups ?? 0),
    },
    narrative,
    dateSeries: dateRows.slice(-30).map((r) => ({
      date: r.created_date,
      label: formatShortDay(r.created_date),
      fullLabel: formatReadableDate(r.created_date),
      count: Number(r.total_count) || 0,
      activeCount: Number(r.active_count) || 0,
      convertedCount: Number(r.converted_count) || 0,
      lostCount: Number(r.lost_count) || 0,
      creatorsOnDay: Number(r.creators_on_day) || 0,
      sampleCreator: r.sample_creator || '—',
    })),
    rhythmHeatmap: {
      weekdays,
      slots,
      maxCount: maxCellCount,
      rows: matrix,
    },
    topCreatorsOrbit: topCreatorRows.map(mapCreatorRow),
    items: pagedCreatorRows.map(mapCreatorRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: totalCreatorCards,
      totalPages,
    },
  };
}

/* ============================================================================
   3. STATUS REPORT ANALYTICS (WITH SERVER-SIDE PAGINATION)
   ============================================================================ */
async function getStatusAnalytics({
  period = 'all',
  fromDate = null,
  toDate = null,
  statusType = 'all',
  viewInId = null,
  search = '',
  sort = 'volume',
  page = 1,
  limit = 6,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 6));
  const offset = (safePage - 1) * safeLimit;
  const dateFilter = buildCreatedDateClauses({ period, fromDate, toDate, alias: 'l' });
  const parsedViewInId = Number(viewInId) > 0 ? Number(viewInId) : null;

  const leadViewClause = parsedViewInId
    ? ` AND EXISTS (SELECT 1 FROM status sv WHERE sv.status_id = l.status_id AND sv.view_in_id = ?)`
    : '';
  const leadParams = parsedViewInId ? [...dateFilter.params, parsedViewInId] : [...dateFilter.params];

  // 1. Global Status KPIs
  const [[globalRow]] = await pool.query(
    `SELECT
       COUNT(*) AS total_leads,
       COALESCE(SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END), 0) AS open_leads,
       COALESCE(SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END), 0) AS won_leads,
       COALESCE(SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END), 0) AS completed_leads,
       COALESCE(SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END), 0) AS loss_leads,
       COALESCE(SUM(CASE WHEN l.is_follow = 1 THEN 1 ELSE 0 END), 0) AS follow_enabled_leads,
       COALESCE(SUM(
         CASE
           WHEN l.follow_up_date IS NOT NULL AND l.follow_up_date < CURDATE() AND ${IS_OPEN_EXPR}
           THEN 1 ELSE 0
         END
       ), 0) AS overdue_leads,
       COALESCE(SUM(l.follow_up_count), 0) AS total_followups,
       COALESCE(ROUND(AVG(l.follow_up_count), 1), 0) AS avg_followups
     FROM leads l
     WHERE ${dateFilter.whereSql}${leadViewClause}`,
    leadParams
  );

  // 2. View Types filter tabs (Lead / Task)
  const [viewTypeRows] = await pool.query(
    `SELECT
       svt.view_in_id,
       svt.view_in_name,
       COUNT(DISTINCT s.status_id) AS status_count,
       COALESCE(SUM(lc.cnt), 0) AS lead_count
     FROM status_view_types svt
     LEFT JOIN status s ON s.view_in_id = svt.view_in_id AND s.is_deleted = 0
     LEFT JOIN (
       SELECT l.status_id, COUNT(*) AS cnt
       FROM leads l
       WHERE ${dateFilter.whereSql}
       GROUP BY l.status_id
     ) lc ON lc.status_id = s.status_id
     GROUP BY svt.view_in_id, svt.view_in_name
     ORDER BY svt.view_in_id ASC`,
    dateFilter.params
  );

  // 3. Unified Status Dataset
  const statusDatasetSql = `
    SELECT
      st.status_key,
      st.status_id,
      st.status_name,
      st.color,
      st.sequence,
      st.is_follow,
      st.is_transfer,
      st.trans_department_name,
      st.status_type_id,
      st.status_type_name,
      st.outcome_bucket,
      st.view_in_id,
      st.view_in_name,
      st.is_active,
      st.lead_count,
      st.followup_count,
      st.avg_followups,
      st.overdue_count,
      st.last_lead_at,
      st.top_assignee_name
    FROM (
      SELECT
        CAST(s.status_id AS CHAR(64)) AS status_key,
        s.status_id AS status_id,
        s.status_name AS status_name,
        COALESCE(NULLIF(TRIM(s.color), ''), '#2563eb') AS color,
        s.sequence AS sequence,
        s.is_follow AS is_follow,
        s.is_transfer AS is_transfer,
        s.trans_department_name AS trans_department_name,
        s.status_type_id AS status_type_id,
        COALESCE(NULLIF(TRIM(s.status_type_name), ''), 'Open Stage') AS status_type_name,
        CASE
          WHEN COALESCE(s.status_type_id, 0) = 1 OR LOWER(COALESCE(s.status_type_name, '')) = 'won' THEN 'won'
          WHEN COALESCE(s.status_type_id, 0) = 3 OR LOWER(COALESCE(s.status_type_name, '')) = 'completed' THEN 'completed'
          WHEN COALESCE(s.status_type_id, 0) = 2 OR LOWER(COALESCE(s.status_type_name, '')) IN ('loss', 'lost') THEN 'loss'
          ELSE 'open'
        END AS outcome_bucket,
        s.view_in_id AS view_in_id,
        s.view_in_name AS view_in_name,
        s.is_active AS is_active,
        COALESCE(agg.lead_count, 0) AS lead_count,
        COALESCE(agg.followup_count, 0) AS followup_count,
        COALESCE(agg.avg_followups, 0) AS avg_followups,
        COALESCE(agg.overdue_count, 0) AS overdue_count,
        agg.last_lead_at AS last_lead_at,
        agg.top_assignee_name AS top_assignee_name
      FROM status s
      LEFT JOIN (
        SELECT
          l.status_id,
          COUNT(*) AS lead_count,
          SUM(l.follow_up_count) AS followup_count,
          ROUND(AVG(l.follow_up_count), 1) AS avg_followups,
          SUM(
            CASE
              WHEN l.follow_up_date IS NOT NULL AND l.follow_up_date < CURDATE() AND ${IS_OPEN_EXPR}
              THEN 1 ELSE 0
            END
          ) AS overdue_count,
          MAX(l.created_at) AS last_lead_at,
          SUBSTRING_INDEX(
            GROUP_CONCAT(NULLIF(TRIM(l.assigned_to_name), '') ORDER BY l.created_at DESC SEPARATOR '||'),
            '||',
            1
          ) AS top_assignee_name
        FROM leads l
        WHERE ${dateFilter.whereSql} AND l.status_id IS NOT NULL
        GROUP BY l.status_id
      ) agg ON agg.status_id = s.status_id
      WHERE s.is_deleted = 0
        ${parsedViewInId ? 'AND s.view_in_id = ?' : ''}
    ) st
  `;

  const datasetParams = parsedViewInId
    ? [...dateFilter.params, parsedViewInId]
    : [...dateFilter.params];

  const [allStatuses] = await pool.query(
    `${statusDatasetSql}
     ORDER BY st.lead_count DESC, st.sequence ASC, st.status_id ASC`,
    datasetParams
  );

  const totalLeads = Number(globalRow?.total_leads ?? 0);
  const openLeads = Number(globalRow?.open_leads ?? 0);
  const wonLeads = Number(globalRow?.won_leads ?? 0);
  const completedLeads = Number(globalRow?.completed_leads ?? 0);
  const lossLeads = Number(globalRow?.loss_leads ?? 0);

  const populatedStatuses = allStatuses.filter((s) => Number(s.lead_count) > 0);
  const dominant = populatedStatuses[0] || allStatuses[0] || null;

  const mapStatusItem = (row) => {
    const count = Number(row.lead_count) || 0;
    const sharePct = pct(count, totalLeads);
    const followupCount = Number(row.followup_count) || 0;
    const avgFollowups = Number(row.avg_followups) || 0;
    const overdueCount = Number(row.overdue_count) || 0;
    const isFollow = Boolean(row.is_follow);
    const isTransfer = Boolean(row.is_transfer);

    let insightText = `Stage #${row.sequence} (${row.view_in_name || 'Lead'}) currently holds 0 leads in this timeframe.`;
    if (count > 0) {
      const followBit = isFollow
        ? overdueCount > 0
          ? `${overdueCount} past-due follow-up${overdueCount === 1 ? '' : 's'}`
          : 'Follow-up active & on schedule'
        : 'Terminal / non-follow stage';
      insightText = `Holds ${count} lead${count === 1 ? '' : 's'} (${sharePct}% share) · ${followupCount} follow-ups logged (${avgFollowups} avg) · ${followBit}.`;
    }

    return {
      statusKey: row.status_key,
      statusId: Number(row.status_id),
      statusName: row.status_name,
      color: row.color || '#2563eb',
      sequence: Number(row.sequence) || 0,
      isFollow,
      isTransfer,
      transDepartmentName: row.trans_department_name || null,
      statusTypeId: row.status_type_id ?? null,
      statusTypeName: row.status_type_name || 'Open Stage',
      outcomeBucket: row.outcome_bucket,
      viewInId: Number(row.view_in_id) || 1,
      viewInName: row.view_in_name || 'Lead',
      isActive: Boolean(row.is_active),
      leadCount: count,
      sharePct,
      followupCount,
      avgFollowups,
      overdueCount,
      lastLeadAt: row.last_lead_at || null,
      topAssigneeName: row.top_assignee_name || '—',
      insightText,
    };
  };

  // Server-side filters & pagination for Status Intelligence Cards
  const cardFilterClauses = [];
  const cardFilterParams = [...datasetParams];

  const normType = String(statusType || 'all').trim().toLowerCase();
  if (normType && normType !== 'all') {
    cardFilterClauses.push(`st.outcome_bucket = ?`);
    cardFilterParams.push(normType);
  }

  const searchTerm = typeof search === 'string' ? search.trim() : '';
  if (searchTerm) {
    cardFilterClauses.push(`(st.status_name LIKE ? OR st.status_type_name LIKE ? OR st.view_in_name LIKE ?)`);
    const like = `%${searchTerm}%`;
    cardFilterParams.push(like, like, like);
  }

  const cardWhereSql = cardFilterClauses.length > 0 ? `WHERE ${cardFilterClauses.join(' AND ')}` : '';

  let orderBySql = 'st.lead_count DESC, st.sequence ASC, st.status_id ASC';
  if (sort === 'sequence') {
    orderBySql = 'st.sequence ASC, st.lead_count DESC';
  } else if (sort === 'followups') {
    orderBySql = 'st.followup_count DESC, st.lead_count DESC';
  }

  const [[countStatusCardsRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM (${statusDatasetSql}) st ${cardWhereSql}`,
    cardFilterParams
  );

  const totalCards = Number(countStatusCardsRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalCards / safeLimit));

  const [pagedRows] = await pool.query(
    `${statusDatasetSql}
     ${cardWhereSql}
     ORDER BY ${orderBySql}
     LIMIT ? OFFSET ?`,
    [...cardFilterParams, safeLimit, offset]
  );

  const typeBreakdown = [
    {
      key: 'open',
      label: 'Open / Active Pipeline',
      leadCount: openLeads,
      sharePct: pct(openLeads, totalLeads),
    },
    {
      key: 'won',
      label: 'Won Deals',
      leadCount: wonLeads,
      sharePct: pct(wonLeads, totalLeads),
    },
    {
      key: 'completed',
      label: 'Completed',
      leadCount: completedLeads,
      sharePct: pct(completedLeads, totalLeads),
    },
    {
      key: 'loss',
      label: 'Loss / Dropped',
      leadCount: lossLeads,
      sharePct: pct(lossLeads, totalLeads),
    },
  ];

  const domShare = dominant ? pct(dominant.lead_count, totalLeads) : 0;
  const narrative =
    totalLeads === 0
      ? 'No leads currently populate these pipeline stages for the selected timeframe.'
      : `${populatedStatuses.length} of ${allStatuses.length} configured pipeline stages actively hold ${totalLeads} lead${
          totalLeads === 1 ? '' : 's'
        }. "${dominant?.status_name || 'Primary Stage'}" concentrates ${domShare}% of volume (${
          dominant?.lead_count || 0
        } leads), with ${openLeads} open, ${wonLeads + completedLeads} won/completed, and ${lossLeads} marked loss.`;

  return {
    kpis: {
      totalLeads,
      totalStatuses: allStatuses.length,
      populatedStatuses: populatedStatuses.length,
      followEnabledStatuses: allStatuses.filter((s) => Boolean(s.is_follow)).length,
      transferStatuses: allStatuses.filter((s) => Boolean(s.is_transfer)).length,
      openLeads,
      wonLeads,
      completedLeads,
      lossLeads,
      positiveRate: pct(wonLeads + completedLeads, totalLeads),
      overdueLeads: Number(globalRow?.overdue_leads ?? 0),
      totalFollowups: Number(globalRow?.total_followups ?? 0),
      avgFollowups: Number(globalRow?.avg_followups ?? 0),
      dominantStatusId: dominant ? Number(dominant.status_id) : null,
      dominantStatusName: dominant?.status_name || '—',
      dominantStatusColor: dominant?.color || '#2563eb',
      dominantStatusCount: Number(dominant?.lead_count ?? 0),
      dominantStatusShare: domShare,
    },
    narrative,
    typeBreakdown,
    viewTypes: viewTypeRows.map((vt) => ({
      viewInId: Number(vt.view_in_id),
      viewInName: vt.view_in_name,
      statusCount: Number(vt.status_count) || 0,
      leadCount: Number(vt.lead_count) || 0,
    })),
    chartStatuses: (populatedStatuses.length > 0 ? populatedStatuses : allStatuses.slice(0, 10))
      .slice(0, 12)
      .map(mapStatusItem),
    items: pagedRows.map(mapStatusItem),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: totalCards,
      totalPages,
    },
  };
}

/* ============================================================================
   4. UNIVERSAL SERVER-SIDE PAGINATED DRILLDOWN LEAD EXPLORER (CARD VIEW)
   ============================================================================ */
async function getDrilldownLeads({
  dimension = 'source',
  value = '',
  period = 'all',
  fromDate = null,
  toDate = null,
  search = '',
  page = 1,
  limit = 8,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 8));
  const offset = (safePage - 1) * safeLimit;

  const dateFilter = buildCreatedDateClauses({ period, fromDate, toDate, alias: 'l' });
  const clauses = [...dateFilter.clauses];
  const params = [...dateFilter.params];

  const cleanVal = String(value ?? '').trim();

  if (dimension === 'source') {
    if (cleanVal === 'uncategorized') {
      clauses.push(`l.source_id IS NULL AND COALESCE(TRIM(l.source_name), '') = ''`);
    } else if (cleanVal.startsWith('name:')) {
      clauses.push(`TRIM(l.source_name) = ?`);
      params.push(cleanVal.slice(5));
    } else if (/^\d+$/.test(cleanVal)) {
      clauses.push(`l.source_id = ?`);
      params.push(Number(cleanVal));
    } else if (cleanVal) {
      clauses.push(`TRIM(l.source_name) = ?`);
      params.push(cleanVal);
    }
  } else if (dimension === 'creator') {
    if (/^\d+$/.test(cleanVal)) {
      clauses.push(`l.created_by_user_id = ?`);
      params.push(Number(cleanVal));
    } else if (cleanVal) {
      clauses.push(`l.created_by_user_name = ?`);
      params.push(cleanVal);
    }
  } else if (dimension === 'creationDate') {
    const dt = sanitizeDateOnly(cleanVal);
    if (dt) {
      clauses.push(`DATE(l.created_at) = ?`);
      params.push(dt);
    }
  } else if (dimension === 'status') {
    if (/^\d+$/.test(cleanVal)) {
      clauses.push(`l.status_id = ?`);
      params.push(Number(cleanVal));
    } else if (cleanVal) {
      clauses.push(`l.status_name = ?`);
      params.push(cleanVal);
    }
  } else if (dimension === 'statusType') {
    const low = cleanVal.toLowerCase();
    if (low === 'won') clauses.push(IS_WON_EXPR);
    else if (low === 'completed') clauses.push(IS_COMPLETED_EXPR);
    else if (low === 'loss') clauses.push(IS_LOST_EXPR);
    else if (low === 'open') clauses.push(IS_OPEN_EXPR);
  }

  const searchTerm = typeof search === 'string' ? search.trim() : '';
  if (searchTerm) {
    const like = `%${searchTerm}%`;
    clauses.push(
      `(l.lead_name LIKE ? OR l.phone LIKE ? OR l.email LIKE ? OR l.status_name LIKE ? OR l.source_name LIKE ? OR l.assigned_to_name LIKE ? OR l.created_by_user_name LIKE ?)`
    );
    params.push(like, like, like, like, like, like, like);
  }

  const whereSql = clauses.join(' AND ');

  const [[summaryRow]] = await pool.query(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN ${IS_OPEN_EXPR} THEN 1 ELSE 0 END), 0) AS active_count,
       COALESCE(SUM(CASE WHEN ${IS_WON_EXPR} THEN 1 ELSE 0 END), 0) AS won_count,
       COALESCE(SUM(CASE WHEN ${IS_COMPLETED_EXPR} THEN 1 ELSE 0 END), 0) AS completed_count,
       COALESCE(SUM(CASE WHEN ${IS_LOST_EXPR} THEN 1 ELSE 0 END), 0) AS lost_count,
       COALESCE(ROUND(AVG(l.follow_up_count), 1), 0) AS avg_followups
     FROM leads l
     WHERE ${whereSql}`,
    params
  );

  const total = Number(summaryRow?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
       l.lead_id,
       l.lead_name,
       l.country_code,
       l.phone,
       l.email,
       l.source_id,
       l.source_name,
       l.assigned_to,
       l.assigned_to_name,
       l.branch_name,
       l.department_name,
       l.status_id,
       l.status_name,
       l.status_type_name,
       l.color,
       l.priority_name,
       l.follow_up_count,
       l.follow_up_date,
       l.created_by_user_id,
       l.created_by_user_name,
       l.created_at,
       CASE
         WHEN ${IS_WON_EXPR} THEN 'won'
         WHEN ${IS_COMPLETED_EXPR} THEN 'completed'
         WHEN ${IS_LOST_EXPR} THEN 'loss'
         ELSE 'open'
       END AS outcome
     FROM leads l
     WHERE ${whereSql}
     ORDER BY l.created_at DESC, l.lead_id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    summary: {
      total,
      activeCount: Number(summaryRow?.active_count ?? 0),
      wonCount: Number(summaryRow?.won_count ?? 0),
      completedCount: Number(summaryRow?.completed_count ?? 0),
      lostCount: Number(summaryRow?.lost_count ?? 0),
      avgFollowups: Number(summaryRow?.avg_followups ?? 0),
    },
    items: rows.map((r) => ({
      id: r.lead_id,
      leadCode: `L${String(r.lead_id).padStart(6, '0')}`,
      leadName: r.lead_name || 'Unnamed Lead',
      countryCode: r.country_code || '',
      phone: r.phone || '',
      email: r.email || '',
      sourceName: r.source_name || 'Direct / Unspecified',
      assignedToName: r.assigned_to_name || 'Unassigned',
      branchName: r.branch_name || '',
      departmentName: r.department_name || '',
      statusName: r.status_name || 'Open',
      statusTypeName: r.status_type_name || '',
      color: r.color || '#2563eb',
      priorityName: r.priority_name || '',
      followUpCount: Number(r.follow_up_count) || 0,
      followUpDate: formatIsoDate(r.follow_up_date),
      createdByUserId: r.created_by_user_id,
      createdByUserName: r.created_by_user_name || 'System',
      createdAt: r.created_at,
      outcome: r.outcome,
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

module.exports = {
  getSourceAnalytics,
  getLeadCreationAnalytics,
  getStatusAnalytics,
  getDrilldownLeads,
};
