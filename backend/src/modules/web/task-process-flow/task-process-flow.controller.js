const taskProcessFlowService = require('../../shared/task-process-flow/task-process-flow.service');

async function getNextTask(req, res) {
  try {
    const taskTypeId = Number(req.query?.taskTypeId ?? req.query?.Task_Type_Id) || null;
    const statusId = Number(req.query?.statusId ?? req.query?.Status_Id) || null;
    const processFlowString =
      typeof req.query?.processFlowString === 'string' ? req.query.processFlowString.trim() : '';
    const leadId = Number(req.query?.leadId ?? req.query?.leadid) || null;
    const rawEf = String(req.query?.enquiryForIds ?? req.query?.Enquiry_For_Id ?? '');
    const enquiryForIds = rawEf
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
    const loginUserId =
      Number(req.query?.loginUserId ?? req.query?.Login_User_Id) ||
      req.user?.userId ||
      req.user?.id ||
      null;

    if (!processFlowString && (!taskTypeId || !statusId)) {
      return res.status(400).json({
        success: false,
        message: 'processFlowString or (taskTypeId and statusId) are required.',
      });
    }

    let eventFields = {};
    if (typeof req.query?.eventFields === 'string' && req.query.eventFields.trim()) {
      try {
        eventFields = JSON.parse(req.query.eventFields);
      } catch {
        eventFields = {};
      }
    }

    const data = await taskProcessFlowService.getNextTask({
      processFlowString,
      taskTypeId,
      leadId,
      statusId,
      enquiryForIds,
      eventFields,
      loginUserId,
    });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error('Error resolving task process flow:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to resolve task process flow.',
    });
  }
}

module.exports = { getNextTask };

