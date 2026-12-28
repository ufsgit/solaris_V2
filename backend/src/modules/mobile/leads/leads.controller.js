const { mobileLeadsList: getMobileLeadsList } = require('../../shared/leads/leads.service');

/**
 * GET /api/mobile/leads/mobileleadslist - Lightweight paginated lead summary list for mobile users.
 */
async function mobileLeadsList(req, res) {
  try {
    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 10));
    const search = typeof req.query?.search === 'string' ? req.query.search.trim() : '';
    const status = typeof req.query?.status === 'string' ? req.query.status.trim() : '';
    const priority = typeof req.query?.priority === 'string' ? req.query.priority.trim() : '';
    const assignedTo = req.query?.assignedTo ? Number(req.query.assignedTo) : null;

    const { items, pagination } = await getMobileLeadsList({
      page,
      limit,
      search,
      status,
      priority,
      assignedTo,
    });

    return res.status(200).json({
      success: true,
      message: 'Leads loaded successfully.',
      data: items,
      pagination,
    });
  } catch (error) {
    console.error('Error fetching mobile leads:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load leads.',
    });
  }
}

module.exports = {
  mobileLeadsList,
};
