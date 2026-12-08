const express = require('express');
const { listLeads, listCalendarLeads } = require('./leads.controller');

const router = express.Router();

router.get('/', listLeads);
router.get('/calendar', listCalendarLeads);

module.exports = router;
