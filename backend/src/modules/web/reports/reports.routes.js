const express = require('express');
const { getFollowupReportHandler } = require('./reports.controller');

const router = express.Router();

router.get('/followups', getFollowupReportHandler);
router.get('/:type', getFollowupReportHandler);

module.exports = router;
