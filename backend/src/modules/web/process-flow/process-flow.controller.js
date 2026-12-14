const processFlowService = require('../../shared/process-flow/process-flow.service');

async function getProcessFlows(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const sourceId = req.query?.sourceId ? Number(req.query.sourceId) : null;
    const enquiryForId = req.query?.enquiryForId ? Number(req.query.enquiryForId) : null;
    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 50));

    const result = await processFlowService.listProcessFlows({
      search,
      sourceId,
      enquiryForId,
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error listing process flows:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load process flows.' });
  }
}

async function getProcessFlowById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid process flow ID.' });
  }
  try {
    const data = await processFlowService.getProcessFlowById(id);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Process flow not found.' });
    }
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error fetching process flow:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load process flow.' });
  }
}

async function createProcessFlow(req, res) {
  try {
    const result = await processFlowService.createProcessFlow(req.body || {});
    return res.status(201).json({
      success: true,
      message: 'Process flow created successfully.',
      data: result,
    });
  } catch (error) {
    console.error('Error creating process flow:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create process flow.' });
  }
}

async function updateProcessFlow(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid process flow ID.' });
  }
  try {
    const result = await processFlowService.updateProcessFlow(id, req.body || {});
    return res.status(200).json({
      success: true,
      message: 'Process flow updated successfully.',
      data: result,
    });
  } catch (error) {
    console.error('Error updating process flow:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update process flow.' });
  }
}

async function deleteProcessFlow(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid process flow ID.' });
  }

  try {
    const deleted = await processFlowService.deleteProcessFlow(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Process flow not found.' });
    }
    return res.status(200).json({ success: true, message: 'Process flow deleted.' });
  } catch (error) {
    console.error('Error deleting process flow:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete process flow.' });
  }
}

async function getProcessFlowCustomFields(req, res) {
  try {
    const page = Math.max(1, Number(req.query?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query?.limit) || 20));
    const result = await processFlowService.listProcessFlowCustomFields({ page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error listing process flow custom fields:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load custom fields.' });
  }
}

module.exports = {
  getProcessFlows,
  getProcessFlowCustomFields,
  getProcessFlowById,
  createProcessFlow,
  updateProcessFlow,
  deleteProcessFlow,
};
