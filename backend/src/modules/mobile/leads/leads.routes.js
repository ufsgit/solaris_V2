const express = require('express');
const { mobileLeadsList } = require('./leads.controller');

const router = express.Router();

router.get('/mobileleadslist', mobileLeadsList);

module.exports = router;
