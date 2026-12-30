const express = require('express');
const controller = require('./audit-logs.controller');

const router = express.Router();

router.get('/', controller.getAuditLogs);
router.get('/:id', controller.getAuditLogById);
router.post('/', controller.createAuditLog);
router.put('/:id', controller.updateAuditLog);
router.delete('/:id', controller.deleteAuditLog);

module.exports = router;
