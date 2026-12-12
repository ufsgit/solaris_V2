const customFieldsService = require('../../../shared/custom-fields/custom-fields.service');

async function getFields(req, res) {
  try {
    const sectionId = req.query?.sectionId ? Number(req.query.sectionId) : null;
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await customFieldsService.getFields({
      sectionId,
      search,
      isActive,
      page,
      limit,
    });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching custom fields:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load custom fields.' });
  }
}

async function createField(req, res) {
  try {
    const fieldName = typeof req.body?.fieldName === 'string' ? req.body.fieldName.trim() : '';
    const fieldLabel = typeof req.body?.fieldLabel === 'string' ? req.body.fieldLabel.trim() : '';
    const fieldType = typeof req.body?.fieldType === 'string' ? req.body.fieldType.trim() : 'text';
    const sectionId = Number(req.body?.sectionId);

    if (!fieldName || !fieldLabel || !sectionId) {
      return res.status(400).json({ success: false, message: 'Invalid custom field data.' });
    }

    const created = await customFieldsService.createField({
      fieldName,
      fieldLabel,
      fieldType,
      sectionId,
      sortOrder: req.body?.sortOrder,
      isRequired: Boolean(req.body?.isRequired),
      isDuplicateCheck: Boolean(req.body?.isDuplicateCheck),
      isIndexed: Boolean(req.body?.isIndexed),
      showInLead: Boolean(req.body?.showInLead),
      showInProcessFlow: Boolean(req.body?.showInProcessFlow),
      hasMultioption: Boolean(req.body?.hasMultioption),
      hasOneValue: Boolean(req.body?.hasOneValue),
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
      options: Array.isArray(req.body?.options) ? req.body.options : [],
    });

    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating custom field:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create custom field.' });
  }
}

async function updateField(req, res) {
  try {
    const fieldId = Number(req.params?.fieldId);
    const fieldName = typeof req.body?.fieldName === 'string' ? req.body.fieldName.trim() : '';
    const fieldLabel = typeof req.body?.fieldLabel === 'string' ? req.body.fieldLabel.trim() : '';
    const fieldType = typeof req.body?.fieldType === 'string' ? req.body.fieldType.trim() : 'text';
    const sectionId = Number(req.body?.sectionId);

    if (!fieldId || !fieldName || !fieldLabel || !sectionId) {
      return res.status(400).json({ success: false, message: 'Invalid custom field data.' });
    }

    const updated = await customFieldsService.updateField(fieldId, {
      fieldName,
      fieldLabel,
      fieldType,
      sectionId,
      sortOrder: req.body?.sortOrder,
      isRequired: Boolean(req.body?.isRequired),
      isDuplicateCheck: Boolean(req.body?.isDuplicateCheck),
      isIndexed: Boolean(req.body?.isIndexed),
      showInLead: Boolean(req.body?.showInLead),
      showInProcessFlow: Boolean(req.body?.showInProcessFlow),
      hasMultioption: Boolean(req.body?.hasMultioption),
      hasOneValue: Boolean(req.body?.hasOneValue),
      isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
      options: Array.isArray(req.body?.options) ? req.body.options : [],
    });

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Custom field not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating custom field:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update custom field.' });
  }
}

async function deleteField(req, res) {
  try {
    const fieldId = Number(req.params?.fieldId);
    if (!fieldId) {
      return res.status(400).json({ success: false, message: 'Invalid field ID.' });
    }

    const deleted = await customFieldsService.deleteField(fieldId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Custom field not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting custom field:', error.message);
    if (error.sqlState === '45000') {
      return res.status(403).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to delete custom field.' });
  }
}

async function getEfMappings(req, res) {
  try {
    const efId = req.query?.efId ? Number(req.query.efId) : null;
    const sectionSearch =
      typeof req.query?.sectionSearch === 'string' ? req.query.sectionSearch : '';
    const data = await customFieldsService.getEfMappings({ efId, sectionSearch });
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
    const created = await customFieldsService.createEfMapping({ efId, efName, fieldId });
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
    const deleted = await customFieldsService.deleteEfMapping(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Mapping not found.' });
    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting ef mapping:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to remove mapping.' });
  }
}

async function getFieldById(req, res) {
  try {
    const fieldId = Number(req.params?.fieldId);
    if (!fieldId) {
      return res.status(400).json({ success: false, message: 'Invalid field id.' });
    }
    const data = await customFieldsService.getFieldById(fieldId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Custom field not found.' });
    }
    return res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching custom field:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load custom field.' });
  }
}

module.exports = {
  getFields,
  getFieldById,
  createField,
  updateField,
  deleteField,
  getEfMappings,
  createEfMapping,
  deleteEfMapping,
};
