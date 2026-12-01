const express = require('express');
const { fetchDashboard } = require('./dashboard.controller');

const router = express.Router();

router.get('/', fetchDashboard);

module.exports = router;
