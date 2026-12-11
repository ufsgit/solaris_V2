const service = require('../../shared/campaign-custom-fields/campaign-custom-fields.service');

async function getMappings(req, res) {
  try {
    const campaignId = req.query?.campaignId ? Number(req.query.campaignId) : null;
    const sectionSearch =
      typeof req.query?.sectionSearch === 'string' ? req.query.sectionSearch : '';

    const data = await service.getMappings({ campaignId, sectionSearch });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching campaign custom field mappings:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load mappings.' });
  }
}

async function createMapping(req, res) {
  try {
    const campaignId = Number(req.body?.campaignId);
    const campaignName =
      typeof req.body?.campaignName === 'string' ? req.body.campaignName.trim() : '';
    const fieldId = Number(req.body?.fieldId);

    if (!campaignId || !campaignName || !fieldId) {
      return res
        .status(400)
        .json({ success: false, message: 'Campaign and Custom Field are required.' });
    }

    const created = await service.createMapping({ campaignId, campaignName, fieldId });
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating campaign custom field mapping:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to assign custom field.',
    });
  }
}

async function deleteMapping(req, res) {
  try {
    const id = Number(req.params?.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid mapping ID.' });
    }

    const deleted = await service.deleteMapping(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Mapping not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting campaign custom field mapping:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete mapping.' });
  }
}

module.exports = {
  getMappings,
  createMapping,
  deleteMapping,
};
