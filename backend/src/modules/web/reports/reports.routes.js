const express = require('express');
const {
  getFollowupReportHandler,
  getSourceAnalyticsHandler,
  getLeadCreationAnalyticsHandler,
  getStatusAnalyticsHandler,
  getDrilldownLeadsHandler,
} = require('./reports.controller');

const router = express.Router();

router.get('/source-analytics', getSourceAnalyticsHandler);
router.get('/lead-creation-analytics', getLeadCreationAnalyticsHandler);
router.get('/status-analytics', getStatusAnalyticsHandler);
router.get('/drilldown-leads', getDrilldownLeadsHandler);
router.get('/followups', getFollowupReportHandler);
router.get('/:type', getFollowupReportHandler);

module.exports = router;
