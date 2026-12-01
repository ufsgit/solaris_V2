const { getDashboardData } = require('./dashboard.service');

/**
 * GET /api/dashboard
 * Returns all dashboard card names, metrics, chart series, and history rows.
 */
async function fetchDashboard(req, res) {
  try {
    const username = typeof req.query.username === 'string' ? req.query.username.trim() : undefined;
    const companyCode =
      typeof req.query.companyCode === 'string' ? req.query.companyCode.trim() : undefined;
    const period = typeof req.query.period === 'string' ? req.query.period.trim() : undefined;

    const data = await getDashboardData({ username, companyCode, period });

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Error fetching dashboard data:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load dashboard data',
    });
  }
}

module.exports = { fetchDashboard };
