const express = require('express');
const { requireAuth } = require('../../../middleware/auth.middleware');
const { upload } = require('../../../config/upload');
const controller = require('./lead-chatbot.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/unread-map', controller.getUnreadMap);
router.post('/sync-facebook', controller.syncFacebook);
router.get('/:leadId/messages', controller.getLeadMessages);
router.post('/:leadId/reply', upload.single('file'), controller.replyToLeadChat);
router.post('/:leadId/mark-read', controller.markLeadChatRead);
router.post('/convert', controller.convertChatToLead);

module.exports = router;
