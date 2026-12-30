const express = require('express');
const authMiddleware = require('../../../middleware/auth.middleware');
const tasksController = require('./tasks.controller');

const router = express.Router();

router.use(authMiddleware);
router.get('/', tasksController.getTasks);
router.get('/lead-tasks', tasksController.getTasksByLeadId);
router.get('/lead/:leadId', tasksController.getTasksByLeadId);
router.get('/:id', tasksController.getTaskById);
router.post('/', tasksController.createTask);
router.post('/:id/followup', tasksController.saveTaskFollowup);
router.put('/:id', tasksController.updateTask);
router.delete('/:id', tasksController.deleteTask);

module.exports = router;

