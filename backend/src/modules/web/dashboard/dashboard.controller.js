const { getDashboardSummary } = require('../../shared/dashboard/dashboard.service');

/**
 * GET /api/dashboard/summary
 * Returns aggregated KPIs, counts, time-series, and breakdowns from
 * leads, lead_followups, status, status_types, and status_view_types.
 */
async function getSummary(req, res) {
  try {
    const period = typeof req.query?.period === 'string' ? req.query.period.trim() : '30d';
    const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    const viewInId = req.query?.viewInId ? Number(req.query.viewInId) : null;

    const data = await getDashboardSummary({ period, search, viewInId });

    return res.status(200).json({
      success: true,
      message: 'Dashboard summary loaded.',
      data,
    });
  } catch (error) {
    console.error('Error loading dashboard summary:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load dashboard summary.',
    });
  }
}

module.exports = { getSummary };
