const express = require('express');
const { getCompanyBranding } = require('./company.controller');

const router = express.Router();

router.get('/branding/:company_code', getCompanyBranding);

module.exports = router;

