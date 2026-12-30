const express = require('express');
const controller = require('./zoho-sync-logs.controller');

const router = express.Router();

router.get('/', controller.getZohoSyncLogs);
router.get('/:id', controller.getZohoSyncLogById);
router.post('/', controller.createZohoSyncLog);
router.put('/:id', controller.updateZohoSyncLog);
router.delete('/:id', controller.deleteZohoSyncLog);

module.exports = router;
