const express = require('express');
const { requireAuth, requireInboxAccess } = require('../../../../middleware/auth.middleware');
const { upload } = require('../../../../config/upload');
const controller = require('./inbox.controller');

const router = express.Router();

router.use(requireAuth, requireInboxAccess);

router.get('/', controller.list);
router.get('/agents', controller.listAgents);
router.get('/:id/messages', controller.getMessages);
router.post('/:id/messages', upload.single('file'), controller.sendMessage);
router.put('/:id', controller.update);
router.put('/:id/contact', controller.updateContact);
router.post('/:id/convert-lead', controller.convertToLead);

module.exports = router;
