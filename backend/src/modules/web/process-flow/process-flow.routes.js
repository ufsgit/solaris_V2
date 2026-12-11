const express = require('express');
const processFlowController = require('./process-flow.controller');

const router = express.Router();

router.get('/', processFlowController.getProcessFlows);
router.delete('/:id', processFlowController.deleteProcessFlow);

module.exports = router;
