const customFieldsService = require('../../../shared/custom-fields/custom-sections.service');

async function getSections(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await customFieldsService.getSections({ search, isActive, page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching custom field sections:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load custom field sections.' });
  }
}

async function createSection(req, res) {
  try {
    const sectionName =
      typeof req.body?.sectionName === 'string' ? req.body.sectionName.trim() : '';
    if (!sectionName) {
      return res.status(400).json({ success: false, message: 'Section name is required.' });
    }

    const created = await customFieldsService.createSection({
      sectionName,
      sortOrder: req.body?.sortOrder,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating custom field section:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create section.' });
  }
}

async function updateSection(req, res) {
  try {
    const sectionId = Number(req.params?.sectionId);
    const sectionName =
      typeof req.body?.sectionName === 'string' ? req.body.sectionName.trim() : '';

    if (!sectionId || !sectionName) {
      return res.status(400).json({ success: false, message: 'Invalid section data.' });
    }

    const updated = await customFieldsService.updateSection(sectionId, {
      sectionName,
      sortOrder: req.body?.sortOrder,
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Section not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating custom field section:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update section.' });
  }
}

async function deleteSection(req, res) {
  try {
    const sectionId = Number(req.params?.sectionId);
    if (!sectionId) {
      return res.status(400).json({ success: false, message: 'Invalid section ID.' });
    }

    const deleted = await customFieldsService.deleteSection(sectionId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Section not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting custom field section:', error.message);
    if (error.sqlState === '45000') {
      return res.status(403).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to delete section.' });
  }
}

module.exports = {
  getSections,
  createSection,
  updateSection,
  deleteSection,
};

