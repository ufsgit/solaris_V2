const express = require('express');
const authMiddleware = require('../../../middleware/auth.middleware');
const controller = require('./task-process-flow.controller');

const router = express.Router();

router.get('/next-task', authMiddleware, controller.getNextTask);

module.exports = router;

