const express = require('express');
const { requireAuth, requireAdmin } = require('../../../../middleware/auth.middleware');
const controller = require('./analytics.controller');

const router = express.Router();

router.get('/chatbots/:id', requireAuth, requireAdmin, controller.getChatbotStats);

module.exports = router;
