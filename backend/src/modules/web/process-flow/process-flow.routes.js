const express = require('express');
const processFlowController = require('./process-flow.controller');

const router = express.Router();

router.get('/', processFlowController.getProcessFlows);
router.get('/custom-fields', processFlowController.getProcessFlowCustomFields);
router.get('/:id', processFlowController.getProcessFlowById);
router.post('/', processFlowController.createProcessFlow);
router.put('/:id', processFlowController.updateProcessFlow);
router.delete('/:id', processFlowController.deleteProcessFlow);

module.exports = router;
