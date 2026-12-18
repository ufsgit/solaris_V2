const express = require('express');
const controller = require('./task-process-flow.controller');

const router = express.Router();

router.get('/next-task', controller.getNextTask);

module.exports = router;

