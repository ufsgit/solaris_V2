const express = require('express');
const { fetchCompanyConfig } = require('./companyconfig.controller');

const router = express.Router();

router.get('/', fetchCompanyConfig);

module.exports = router;
