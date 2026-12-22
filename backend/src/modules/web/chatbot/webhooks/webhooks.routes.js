const express = require('express');
const { webhookLimiter } = require('../../../../middleware/rate-limit.middleware');
const controller = require('./webhooks.controller');
const integrationController = require('../../integration/integration.controller');

const router = express.Router();

router.use(webhookLimiter);

router.get('/meta/leadgen', integrationController.verifyLeadgenWebhook);
router.post('/meta/leadgen', integrationController.receiveLeadgenWebhook);

router.get('/meta', controller.verifyMeta);
router.post('/meta', controller.receiveMeta);

router.get('/whatsapp', controller.verifyWhatsApp);
router.post('/whatsapp', controller.receiveWhatsApp);

router.get('/facebook', controller.verifyFacebook);
router.post('/facebook', controller.receiveFacebook);

router.get('/instagram', controller.verifyInstagram);
router.post('/instagram', controller.receiveInstagram);

module.exports = router;
