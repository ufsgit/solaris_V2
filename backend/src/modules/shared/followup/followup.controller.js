const { saveLeadFollowup, getLeadFollowups } = require('./followup.service');

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

async function createFollowup(req, res) {
  try {
    const leadId = parsePositiveInt(req.body?.leadId ?? req.params?.leadId);
    if (!leadId) {
      return res.status(400).json({
        success: false,
        message: 'Valid leadId is required.',
      });
    }

    const byUserId = parsePositiveInt(req.user?.userId ?? req.user?.id);
    const byUserName = req.user?.fullName || req.user?.userName || req.user?.username || null;

    const result = await saveLeadFollowup({
      leadId,
      statusName: req.body?.statusName ?? '',
      followUpDate: req.body?.followUpDate ?? '',
      branchName: req.body?.branchName ?? '',
      departmentName: req.body?.departmentName ?? '',
      employeeName: req.body?.assignedToName ?? req.body?.employeeName ?? '',
      byUserId,
      byUserName,
      remark: req.body?.lossReason ?? req.body?.remark ?? '',
    });

    if (!result.lead) {
      return res.status(404).json({
        success: false,
        message: 'Lead not found.',
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Follow-up saved successfully.',
      data: result.lead,
      followUpId: result.followUpId,
    });
  } catch (error) {
    console.error('Error saving lead follow-up:', error.message);
    const status = error.statusCode || 500;
    return res.status(status).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to save follow-up.',
    });
  }
}

async function listFollowups(req, res) {
  try {
    const leadId = parsePositiveInt(req.params?.leadId);
    if (!leadId) {
      return res.status(400).json({
        success: false,
        message: 'Invalid lead ID.',
      });
    }

    const items = await getLeadFollowups(leadId);
    return res.status(200).json({
      success: true,
      message: 'Follow-ups loaded successfully.',
      data: items,
    });
  } catch (error) {
    console.error('Error fetching lead follow-ups:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to load follow-ups.',
    });
  }
}

module.exports = {
  createFollowup,
  listFollowups,
};
