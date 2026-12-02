const express = require('express');
const { resolveCompanyUrl } = require('./company.controller');

const router = express.Router();

router.post('/companycode', resolveCompanyUrl);

module.exports = router;

