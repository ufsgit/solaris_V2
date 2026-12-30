const express = require('express');
const controller = require('./company-setting.controller');

const router = express.Router();

router.get('/', controller.getCompanySettings);
router.get('/:id', controller.getCompanySettingById);
router.post('/', controller.createCompanySetting);
router.put('/:id', controller.updateCompanySetting);
router.delete('/:id', controller.deleteCompanySetting);

module.exports = router;
