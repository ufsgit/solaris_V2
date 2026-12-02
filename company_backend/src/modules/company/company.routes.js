const express = require('express');
const { resolveCompanyUrl } = require('./company.controller');

const router = express.Router();

router.get('/companycode/:company_code', resolveCompanyUrl);

module.exports = router;

