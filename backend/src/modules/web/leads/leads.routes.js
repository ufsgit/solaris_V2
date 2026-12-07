const express = require('express');
const { listLeads } = require('./leads.controller');

const router = express.Router();

router.get('/', listLeads);

module.exports = router;
