const zohoSyncLogsService = require('../../shared/zoho-sync-logs/zoho-sync-logs.service');

async function getZohoSyncLogs(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const syncStatus = typeof req.query?.syncStatus === 'string' ? req.query.syncStatus : '';
    const entityType = typeof req.query?.entityType === 'string' ? req.query.entityType : '';
    const activeFilter = typeof req.query?.active === 'string' ? req.query.active : 'all';
    const isActive = activeFilter === 'active' ? 1 : activeFilter === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await zohoSyncLogsService.getZohoSyncLogs({
      search,
      syncStatus,
      entityType,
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
    console.error('Error fetching Zoho sync logs:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load Zoho sync logs.' });
  }
}

async function getZohoSyncLogById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid Zoho sync log ID.' });
  }
  try {
    const item = await zohoSyncLogsService.getZohoSyncLogById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Zoho sync log not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching Zoho sync log:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load Zoho sync log.' });
  }
}

async function createZohoSyncLog(req, res) {
  try {
    const created = await zohoSyncLogsService.createZohoSyncLog(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Zoho sync log created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating Zoho sync log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create Zoho sync log.',
    });
  }
}

async function updateZohoSyncLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid Zoho sync log ID.' });
  }
  try {
    const updated = await zohoSyncLogsService.updateZohoSyncLog(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Zoho sync log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Zoho sync log updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating Zoho sync log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update Zoho sync log.',
    });
  }
}

async function deleteZohoSyncLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid Zoho sync log ID.' });
  }
  try {
    const deleted = await zohoSyncLogsService.deleteZohoSyncLog(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Zoho sync log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Zoho sync log deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting Zoho sync log:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete Zoho sync log.' });
  }
}

module.exports = {
  getZohoSyncLogs,
  getZohoSyncLogById,
  createZohoSyncLog,
  updateZohoSyncLog,
  deleteZohoSyncLog,
};
