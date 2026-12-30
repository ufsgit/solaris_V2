const companySettingService = require('../../shared/company-setting/company-setting.service');

async function getCompanySettings(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await companySettingService.getCompanySettings({
      search,
      isActive,
      companyId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching company settings:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load company settings.' });
  }
}

async function getCompanySettingById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid company setting ID.' });
  }
  try {
    const item = await companySettingService.getCompanySettingById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Company setting not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching company setting:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load company setting.' });
  }
}

async function createCompanySetting(req, res) {
  try {
    const created = await companySettingService.createCompanySetting(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Company setting created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating company setting:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create company setting.',
    });
  }
}

async function updateCompanySetting(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid company setting ID.' });
  }
  try {
    const updated = await companySettingService.updateCompanySetting(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Company setting not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Company setting updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating company setting:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update company setting.',
    });
  }
}

async function deleteCompanySetting(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid company setting ID.' });
  }
  try {
    const deleted = await companySettingService.deleteCompanySetting(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Company setting not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Company setting deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting company setting:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete company setting.' });
  }
}

module.exports = {
  getCompanySettings,
  getCompanySettingById,
  createCompanySetting,
  updateCompanySetting,
  deleteCompanySetting,
};
