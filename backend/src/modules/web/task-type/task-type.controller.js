const taskTypeService = require('../../shared/task-type/task-type.service');

async function list(req, res, next) {
  try {
    const search = String(req.query.search || '');
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15));

    const result = await taskTypeService.listTaskTypes({ search, page, limit });
    return res.json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (err) {
    console.error('TaskType create error:', err.message);
    return next(err);
  }
}

async function getById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid task type ID.' });
    }
    const item = await taskTypeService.getTaskTypeById(id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'Task type not found.' });
    }
    return res.json({ success: true, data: item });
  } catch (err) {
    console.error('TaskType create error:', err.message);
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const payload = req.body || {};
    if (!String(payload.name || '').trim()) {
      return res.status(400).json({ success: false, message: 'Task Type name is required.' });
    }
    const created = await taskTypeService.createTaskType(payload);
    return res.status(201).json({
      success: true,
      message: 'Task Type created successfully.',
      data: created,
    });
  } catch (err) {
    console.error('TaskType create error:', err.message);
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid task type ID.' });
    }
    const payload = req.body || {};
    if (!String(payload.name || '').trim()) {
      return res.status(400).json({ success: false, message: 'Task Type name is required.' });
    }
    const updated = await taskTypeService.updateTaskType(id, payload);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Task type not found.' });
    }
    return res.json({
      success: true,
      message: 'Task Type updated successfully.',
    });
  } catch (err) {
    console.error('TaskType create error:', err.message);
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Invalid task type ID.' });
    }
    const deleted = await taskTypeService.deleteTaskType(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Task type not found.' });
    }
    return res.json({
      success: true,
      message: 'Task Type deleted successfully.',
    });
  } catch (err) {
    console.error('TaskType create error:', err.message);
    return next(err);
  }
}

module.exports = {
  list,
  getById,
  create,
  update,
  remove,
};
