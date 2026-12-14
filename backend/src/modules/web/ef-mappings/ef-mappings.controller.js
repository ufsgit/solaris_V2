const efMappingsService = require('../../shared/ef-mappings/ef-mappings.service');

async function getEfMappings(req, res) {
  try {
    const efId = req.query?.efId ? Number(req.query.efId) : null;
    const sectionSearch =
      typeof req.query?.sectionSearch === 'string' ? req.query.sectionSearch : '';
    const data = await efMappingsService.getEfMappings({ efId, sectionSearch });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching ef mappings:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load mappings.' });
  }
}

async function createEfMapping(req, res) {
  try {
    const efId = Number(req.body?.efId);
    const efName = typeof req.body?.efName === 'string' ? req.body.efName.trim() : '';
    const fieldId = Number(req.body?.fieldId);
    if (!efId || !efName || !fieldId) {
      return res.status(400).json({ success: false, message: 'Invalid mapping data.' });
    }
    const created = await efMappingsService.createEfMapping({ efId, efName, fieldId });
    if (!created) {
      return res.status(404).json({ success: false, message: 'Custom field not found.' });
    }
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'This custom field is already assigned to the selected Enquiry For.',
      });
    }
    console.error('Error creating ef mapping:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to assign custom field.' });
  }
}

async function deleteEfMapping(req, res) {
  try {
    const id = Number(req.params?.id);
    if (!id) return res.status(400).json({ success: false, message: 'Invalid mapping ID.' });
    const deleted = await efMappingsService.deleteEfMapping(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Mapping not found.' });
    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting ef mapping:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to remove mapping.' });
  }
}

module.exports = {
  getEfMappings,
  createEfMapping,
  deleteEfMapping,
};

