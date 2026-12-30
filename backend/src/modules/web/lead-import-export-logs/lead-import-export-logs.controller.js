const logsService = require('../../shared/lead-import-export-logs/lead-import-export-logs.service');

async function getLeadImportExportLogs(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const type = typeof req.query?.type === 'string' ? req.query.type : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await logsService.getLeadImportExportLogs({
      search,
      type,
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
    console.error('Error fetching lead import/export logs:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load lead import/export logs.' });
  }
}

async function getLeadImportExportLogById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid log ID.' });
  }
  try {
    const item = await logsService.getLeadImportExportLogById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Log not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching lead import/export log:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to load lead import/export log.' });
  }
}

async function createLeadImportExportLog(req, res) {
  try {
    const created = await logsService.createLeadImportExportLog(req.body || {}, req.user || null);
    return res.status(201).json({
      success: true,
      message: 'Lead import/export log created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating lead import/export log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create lead import/export log.',
    });
  }
}

async function updateLeadImportExportLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid log ID.' });
  }
  try {
    const updated = await logsService.updateLeadImportExportLog(
      id,
      req.body || {},
      req.user || null
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Lead import/export log updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating lead import/export log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update lead import/export log.',
    });
  }
}

async function deleteLeadImportExportLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid log ID.' });
  }
  try {
    const deleted = await logsService.deleteLeadImportExportLog(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Lead import/export log deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting lead import/export log:', error.message);
    return res
      .status(500)
      .json({ success: false, message: 'Failed to delete lead import/export log.' });
  }
}

module.exports = {
  getLeadImportExportLogs,
  getLeadImportExportLogById,
  createLeadImportExportLog,
  updateLeadImportExportLog,
  deleteLeadImportExportLog,
};
