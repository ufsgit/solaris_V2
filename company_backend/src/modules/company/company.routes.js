const express = require('express');
const { resolveCompanyUrl } = require('./company.controller');

const router = express.Router();

router.get('/:company_code', resolveCompanyUrl);

module.exports = router;

