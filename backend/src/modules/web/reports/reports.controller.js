const {
  VALID_REPORT_TYPES,
  getFollowupReport,
} = require('../../shared/reports/reports.service');
const {
  getSourceAnalytics,
  getLeadCreationAnalytics,
  getStatusAnalytics,
  getDrilldownLeads,
} = require('../../shared/reports/analytics-reports.service');

function parseOptionalPositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function readCommonQuery(req, defaultLimit = 6) {
  const period = typeof req.query?.period === 'string' ? req.query.period.trim() : 'all';
  const fromDate = typeof req.query?.fromDate === 'string' ? req.query.fromDate.trim() : null;
  const toDate = typeof req.query?.toDate === 'string' ? req.query.toDate.trim() : null;
  const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
  const sort = typeof req.query?.sort === 'string' ? req.query.sort.trim() : '';
  const page = Math.max(1, Number(req.query?.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query?.limit) || defaultLimit));
  return { period, fromDate, toDate, search, sort, page, limit };
}

/**
 * Handles GET requests for follow-up reports (pending, today, upcoming).
 */
async function getFollowupReportHandler(req, res) {
  try {
    const rawType = req.params?.type ?? req.query?.type ?? 'pending';
    const type = String(rawType).trim().toLowerCase();

    if (!VALID_REPORT_TYPES.has(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid report type. Expected pending, today, or upcoming.',
      });
    }

    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 15));
    const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query?.status === 'string' ? req.query.status.trim() : '';
    const priority = typeof req.query?.priority === 'string' ? req.query.priority.trim() : '';
    const assignedTo = parseOptionalPositiveInt(req.query?.assignedTo);

    const { items, pagination } = await getFollowupReport({
      type,
      page,
      limit,
      search,
      status,
      priority,
      assignedTo,
    });

    return res.status(200).json({
      success: true,
      message: 'Report loaded successfully.',
      data: items,
      pagination,
    });
  } catch (error) {
    console.error('Error loading follow-up report:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load follow-up report.',
    });
  }
}

async function getSourceAnalyticsHandler(req, res) {
  try {
    const q = readCommonQuery(req, 6);
    const data = await getSourceAnalytics({
      ...q,
      sort: q.sort || 'volume',
    });
    return res.status(200).json({
      success: true,
      message: 'Source analytics loaded.',
      data,
    });
  } catch (error) {
    console.error('Error loading source analytics:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load source analytics report.',
    });
  }
}

async function getLeadCreationAnalyticsHandler(req, res) {
  try {
    const q = readCommonQuery(req, 6);
    const data = await getLeadCreationAnalytics({
      ...q,
      sort: q.sort || 'created',
    });
    return res.status(200).json({
      success: true,
      message: 'Lead creation analytics loaded.',
      data,
    });
  } catch (error) {
    console.error('Error loading lead creation analytics:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load lead creation report.',
    });
  }
}

async function getStatusAnalyticsHandler(req, res) {
  try {
    const q = readCommonQuery(req, 6);
    const statusType = typeof req.query?.statusType === 'string' ? req.query.statusType.trim() : 'all';
    const viewInId = parseOptionalPositiveInt(req.query?.viewInId);
    const data = await getStatusAnalytics({
      ...q,
      sort: q.sort || 'volume',
      statusType,
      viewInId,
    });
    return res.status(200).json({
      success: true,
      message: 'Status analytics loaded.',
      data,
    });
  } catch (error) {
    console.error('Error loading status analytics:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load status report.',
    });
  }
}

async function getDrilldownLeadsHandler(req, res) {
  try {
    const q = readCommonQuery(req, 8);
    const dimension = typeof req.query?.dimension === 'string' ? req.query.dimension.trim() : 'source';
    const value = typeof req.query?.value === 'string' ? req.query.value.trim() : '';
    const data = await getDrilldownLeads({
      dimension,
      value,
      period: q.period,
      fromDate: q.fromDate,
      toDate: q.toDate,
      search: q.search,
      page: q.page,
      limit: q.limit,
    });
    return res.status(200).json({
      success: true,
      message: 'Drilldown leads loaded.',
      data,
    });
  } catch (error) {
    console.error('Error loading drilldown leads:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load drilldown leads.',
    });
  }
}

module.exports = {
  getFollowupReportHandler,
  getSourceAnalyticsHandler,
  getLeadCreationAnalyticsHandler,
  getStatusAnalyticsHandler,
  getDrilldownLeadsHandler,
};
