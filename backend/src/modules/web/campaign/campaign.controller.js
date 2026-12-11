const campaignService = require('../../shared/campaign/campaign.service');

async function getCampaigns(req, res) {
  try {
    const search = typeof req.query?.search === 'string' ? req.query.search : '';
    const status = typeof req.query?.status === 'string' ? req.query.status : 'all';
    const isActive = status === 'active' ? 1 : status === 'inactive' ? 0 : null;
    const page = Number(req.query?.page) || 1;
    const limit = Number(req.query?.limit) || 10;

    const result = await campaignService.getCampaigns({ search, isActive, page, limit });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error fetching campaigns:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load campaigns.' });
  }
}

async function createCampaign(req, res) {
  try {
    const campaignName =
      typeof req.body?.campaignName === 'string' ? req.body.campaignName.trim() : '';
    if (!campaignName) {
      return res.status(400).json({ success: false, message: 'Campaign name is required.' });
    }

    const created = await campaignService.createCampaign({
      ...req.body,
      campaignName,
    });
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    console.error('Error creating campaign:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to create campaign.' });
  }
}

async function updateCampaign(req, res) {
  try {
    const campaignId = Number(req.params?.campaignId);
    const campaignName =
      typeof req.body?.campaignName === 'string' ? req.body.campaignName.trim() : '';

    if (!campaignId || !campaignName) {
      return res.status(400).json({ success: false, message: 'Invalid campaign data.' });
    }

    const updated = await campaignService.updateCampaign(campaignId, {
      ...req.body,
      campaignName,
    });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    return res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating campaign:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to update campaign.' });
  }
}

async function deleteCampaign(req, res) {
  try {
    const campaignId = Number(req.params?.campaignId);
    if (!campaignId) {
      return res.status(400).json({ success: false, message: 'Invalid campaign ID.' });
    }

    const deleted = await campaignService.deleteCampaign(campaignId);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Campaign not found.' });
    }

    return res.status(200).json({ success: true, data: null });
  } catch (error) {
    console.error('Error deleting campaign:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete campaign.' });
  }
}

async function getNextAssignee(req, res) {
  try {
    const campaignId = Number(req.params?.campaignId);
    if (!campaignId) {
      return res.status(400).json({ success: false, message: 'Invalid campaign ID.' });
    }

    const assignee = await campaignService.getNextAssignee(campaignId);
    if (!assignee) {
      return res.status(404).json({ success: false, message: 'No active assignee found.' });
    }

    return res.status(200).json({ success: true, data: assignee });
  } catch (error) {
    console.error('Error resolving campaign assignee:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to resolve assignee.' });
  }
}

module.exports = {
  getCampaigns,
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getNextAssignee,
};
