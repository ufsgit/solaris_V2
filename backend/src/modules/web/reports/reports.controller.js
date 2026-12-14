const {
  VALID_REPORT_TYPES,
  getFollowupReport,
} = require('../../shared/reports/reports.service');

function parseOptionalPositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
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

module.exports = {
  getFollowupReportHandler,
};
