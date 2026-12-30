const express = require('express');
const controller = require('./lead-import-export-logs.controller');

const router = express.Router();

router.get('/', controller.getLeadImportExportLogs);
router.get('/:id', controller.getLeadImportExportLogById);
router.post('/', controller.createLeadImportExportLog);
router.put('/:id', controller.updateLeadImportExportLog);
router.delete('/:id', controller.deleteLeadImportExportLog);

module.exports = router;
