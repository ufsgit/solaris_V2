const express = require('express');
const authMiddleware = require('../../../middleware/auth.middleware');
const controller = require('./task-type.controller');

const router = express.Router();

router.get('/:id/task-type-status', authMiddleware, controller.getStatuses);

module.exports = router;
