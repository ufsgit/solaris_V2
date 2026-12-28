const taskTypeService = require('./task-type.service');

async function getStatuses(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid task type ID.' });
    }
    const statuses = await taskTypeService.getTaskTypeStatuses(id);
    if (statuses === null) {
      return res.status(404).json({ success: false, message: 'Task type not found.' });
    }
    return res.json({ success: true, data: statuses });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getStatuses };

