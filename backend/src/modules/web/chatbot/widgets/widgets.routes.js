const express = require('express');
const { requireAuth, requireAdmin } = require('../../../../middleware/auth.middleware');
const { widgetPublicLimiter } = require('../../../../middleware/rate-limit.middleware');
const controller = require('./widgets.controller');

const router = express.Router();

// Public widget endpoints (no JWT; protected by widget_token, allowed_domains & rate limiter)
router.get('/:token/embed.js', widgetPublicLimiter, controller.serveEmbedScript);
router.post('/:token/message', widgetPublicLimiter, controller.handlePublicMessage);

// Admin CRUD endpoints
router.get('/', requireAuth, requireAdmin, controller.list);
router.post('/', requireAuth, requireAdmin, controller.create);
router.put('/:id', requireAuth, requireAdmin, controller.update);
router.delete('/:id', requireAuth, requireAdmin, controller.remove);

module.exports = router;
