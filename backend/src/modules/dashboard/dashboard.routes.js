const express = require('express');
const { getSummary } = require('./dashboard.controller');

const router = express.Router();

router.get('/summary', getSummary);

module.exports = router;
