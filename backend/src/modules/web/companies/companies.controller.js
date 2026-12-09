const companiesService = require('../../shared/companies/companies.service');

async function getCompanies(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 10));
    const result = await companiesService.listCompaniesPaginated({ search, status, page, limit });

    return res.status(200).json({
      success: true,
      message: 'Companies loaded.',
      data: result.data,
      pagination: result.pagination,
      stats: result.stats,
    });
  } catch (error) {
    console.error('Error listing companies:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load companies.',
    });
  }
}

async function getCompanyDetail(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid company ID.' });
    }

    const data = await companiesService.getCompanyById(id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Company details loaded.',
      data,
    });
  } catch (error) {
    console.error('Error fetching company:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load company details.',
    });
  }
}

async function createCompany(req, res) {
  try {
    const companyName = String(req.body?.companyName || '').trim();
    const companyCode = String(req.body?.companyCode || '').trim();
    if (!companyName || !companyCode) {
      return res.status(400).json({
        success: false,
        message: 'Company name and company code are required.',
      });
    }

    const data = await companiesService.upsertCompany(0, {
      ...req.body,
      companyName,
      companyCode,
    });

    return res.status(201).json({
      success: true,
      message: 'Company registered successfully.',
      data,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Company code already exists.',
      });
    }
    console.error('Error creating company:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to register company.',
    });
  }
}

async function updateCompany(req, res) {
  try {
    const id = Number(req.params.id);
    const companyName = String(req.body?.companyName || '').trim();
    const companyCode = String(req.body?.companyCode || '').trim();
    if (!id || !companyName || !companyCode) {
      return res.status(400).json({
        success: false,
        message: 'Valid company ID, name, and code are required.',
      });
    }

    const data = await companiesService.upsertCompany(id, {
      ...req.body,
      companyName,
      companyCode,
    });
    if (!data) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Company updated successfully.',
      data,
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'Company code already exists.',
      });
    }
    console.error('Error updating company:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to update company.',
    });
  }
}

async function removeCompany(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid company ID.' });
    }

    const deleted = await companiesService.deleteCompany(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Company not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Company removed successfully.',
    });
  } catch (error) {
    console.error('Error deleting company:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete company.',
    });
  }
}

async function saveSettings(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid company ID.' });
    }

    const data = await companiesService.upsertCompanySettings(id, req.body || {});
    return res.status(200).json({
      success: true,
      message: 'Company settings saved.',
      data,
    });
  } catch (error) {
    console.error('Error saving company settings:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to save company settings.',
    });
  }
}

async function saveGst(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid company ID.' });
    }

    const data = await companiesService.upsertCompanyGst(id, req.body || {});
    return res.status(200).json({
      success: true,
      message: 'GST configuration saved.',
      data,
    });
  } catch (error) {
    console.error('Error saving GST config:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to save GST configuration.',
    });
  }
}

async function saveFinancialYear(req, res) {
  try {
    const companyId = Number(req.params.id);
    const fyId = Number(req.params.fyId || 0);
    const fyName = String(req.body?.fyName || '').trim();
    const startDate = String(req.body?.startDate || '').trim();
    const endDate = String(req.body?.endDate || '').trim();

    if (!companyId || !fyName || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Company ID, financial year name, start date, and end date are required.',
      });
    }

    const data = await companiesService.upsertFinancialYear(companyId, fyId, {
      ...req.body,
      fyName,
      startDate,
      endDate,
    });

    return res.status(fyId ? 200 : 201).json({
      success: true,
      message: fyId ? 'Financial year updated.' : 'Financial year added.',
      data,
    });
  } catch (error) {
    console.error('Error saving financial year:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to save financial year.',
    });
  }
}

async function removeFinancialYear(req, res) {
  try {
    const companyId = Number(req.params.id);
    const fyId = Number(req.params.fyId);
    if (!companyId || !fyId) {
      return res.status(400).json({ success: false, message: 'Invalid IDs.' });
    }

    const deleted = await companiesService.deleteFinancialYear(companyId, fyId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Financial year not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Financial year removed.',
    });
  } catch (error) {
    console.error('Error deleting financial year:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove financial year.',
    });
  }
}

module.exports = {
  getCompanies,
  getCompanyDetail,
  createCompany,
  updateCompany,
  removeCompany,
  saveSettings,
  saveGst,
  saveFinancialYear,
  removeFinancialYear,
};
