const { getDropdownOptions } = require('./dropdown.service');

async function fetchDropdownOptions(req, res) {
  try {
    const type = typeof req.query?.type === 'string' ? req.query.type.trim() : '';
    if (!type) {
      return res.status(400).json({ success: false, message: 'type is required.' });
    }

    const parentId = req.query?.parentId ? Number(req.query.parentId) : null;
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 20;

    const result = await getDropdownOptions({ type, parentId, search, page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching dropdown options:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load dropdown options.' });
  }
}

module.exports = { fetchDropdownOptions };

