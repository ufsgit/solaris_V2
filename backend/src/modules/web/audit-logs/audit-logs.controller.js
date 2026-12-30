const auditLogsService = require('../../shared/audit-logs/audit-logs.service');

async function getAuditLogs(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const entityType = typeof req.query?.entityType === 'string' ? req.query.entityType : '';
    const action = typeof req.query?.action === 'string' ? req.query.action : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const companyId = req.query?.companyId ?? null;
    const userId = req.query?.userId ?? null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await auditLogsService.getAuditLogs({
      search,
      entityType,
      action,
      isActive,
      companyId,
      userId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load audit logs.' });
  }
}

async function getAuditLogById(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid audit log ID.' });
  }
  try {
    const item = await auditLogsService.getAuditLogById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Audit log not found.' });
    }
    return res.status(200).json({ success: true, data: item });
  } catch (error) {
    console.error('Error fetching audit log:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load audit log.' });
  }
}

async function createAuditLog(req, res) {
  try {
    const created = await auditLogsService.createAuditLog(req.body || {}, req.user || null);
    return res.status(201).json({
      success: true,
      message: 'Audit log created successfully.',
      data: created,
    });
  } catch (error) {
    console.error('Error creating audit log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to create audit log.',
    });
  }
}

async function updateAuditLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid audit log ID.' });
  }
  try {
    const updated = await auditLogsService.updateAuditLog(id, req.body || {}, req.user || null);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Audit log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Audit log updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating audit log:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to update audit log.',
    });
  }
}

async function deleteAuditLog(req, res) {
  const id = Number(req.params?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid audit log ID.' });
  }
  try {
    const deleted = await auditLogsService.deleteAuditLog(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Audit log not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Audit log deleted successfully.',
      data: null,
    });
  } catch (error) {
    console.error('Error deleting audit log:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete audit log.' });
  }
}

module.exports = {
  getAuditLogs,
  getAuditLogById,
  createAuditLog,
  updateAuditLog,
  deleteAuditLog,
};
