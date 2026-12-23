const tasksService = require('../../shared/tasks/tasks.service');

async function getTasks(req, res) {
  try {
    const rawIsFollow = req.query?.isFollow;
    const isFollow =
      rawIsFollow === '0' || rawIsFollow === '1' ? Number(rawIsFollow) : null;
    const result = await tasksService.listTasks({
      search: typeof req.query?.search === 'string' ? req.query.search : '',
      taskStatusId: req.query?.taskStatusId ? Number(req.query.taskStatusId) : null,
      isFollow,
      page: req.query?.page ? Number(req.query.page) : 1,
      limit: req.query?.limit ? Number(req.query.limit) : 10,
    });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error listing tasks:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load tasks.' });
  }
}

async function getTasksByLeadId(req, res) {
  const leadId = Number(req.query?.leadId ?? req.params?.leadId);
  if (!Number.isInteger(leadId) || leadId <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid lead ID.' });
  }
  try {
    const rawIsFollow = req.query?.isFollow;
    const isFollow =
      rawIsFollow === '0' || rawIsFollow === '1' ? Number(rawIsFollow) : null;
    const result = await tasksService.listTasksByLeadId(leadId, {
      search: typeof req.query?.search === 'string' ? req.query.search : '',
      isFollow,
      page: req.query?.page ? Number(req.query.page) : 1,
      limit: req.query?.limit ? Number(req.query.limit) : 10,
    });
    return res.status(200).json({
      success: true,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error('Error listing tasks for lead:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load lead tasks.' });
  }
}

async function getTaskById(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid task ID.' });
  }
  try {
    const task = await tasksService.getTaskById(id);
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    return res.status(200).json({ success: true, data: task });
  } catch (error) {
    console.error('Error fetching task:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to load task.' });
  }
}

async function createTask(req, res) {
  try {
    const created = await tasksService.createTask(req.body || {}, req.user || null);
    return res.status(201).json({
      success: true,
      message: `Task "${created.taskName}" created successfully.`,
      data: created,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error creating task:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to create task.',
    });
  }
}

async function updateTask(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid task ID.' });
  }
  try {
    const updated = await tasksService.updateTask(id, req.body || {});
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    return res.status(200).json({
      success: true,
      message: `Task "${updated.taskName}" updated successfully.`,
      data: updated,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error('Error updating task:', error.message);
    return res.status(status).json({
      success: false,
      message: status < 500 ? error.message : 'Failed to update task.',
    });
  }
}

async function deleteTask(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid task ID.' });
  }
  try {
    const deleted = await tasksService.deleteTask(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    console.error('Error deleting task:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to delete task.' });
  }
}

async function saveTaskFollowup(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, message: 'Invalid task ID.' });
  }
  try {
    const data = await tasksService.saveTaskFollowup(id, req.body || {}, req.user || null);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Task follow-up saved successfully.',
      data,
    });
  } catch (error) {
    console.error('Error saving task follow-up:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : 'Failed to save task follow-up.',
    });
  }
}

module.exports = {
  getTasks,
  getTasksByLeadId,
  getTaskById,
  createTask,
  saveTaskFollowup,
  updateTask,
  deleteTask,
};
