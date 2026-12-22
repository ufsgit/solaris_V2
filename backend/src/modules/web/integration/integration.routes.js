const express = require('express');
const { requireAuth } = require('../../../middleware/auth.middleware');
const controller = require('./integration.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', controller.getState);
router.put('/facebook', controller.saveFacebook);
router.post('/facebook', controller.saveFacebook);
router.post('/:channel/toggle', controller.toggleChannel);
router.post('/:channel/test', controller.testChannel);
router.post('/:channel/disconnect', controller.disconnectChannel);

module.exports = router;
