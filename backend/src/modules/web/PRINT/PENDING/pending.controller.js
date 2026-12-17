const { getPendingPrintPayload } = require('./pending.service');

/**
 * GET /api/web/print/pending
 * Returns lightweight JSON payload for frontend index.html print rendering.
 */
async function getPendingPrintDataHandler(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    const requestedBy = req.user?.userName || req.user?.username || '';

    const data = await getPendingPrintPayload({ search, requestedBy });

    return res.status(200).json({
      success: true,
      message: 'Pending follow-ups print data loaded.',
      data,
    });
  } catch (error) {
    console.error('Error loading pending print data:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load pending follow-ups print data.',
    });
  }
}

module.exports = {
  getPendingPrintDataHandler,
};
