const express = require('express');
const { fetchCompanyConfig, fetchAppConfig } = require('./companyconfig.controller');

const router = express.Router();

router.get('/', fetchCompanyConfig);
router.get('/app-config', fetchAppConfig);

module.exports = router;
