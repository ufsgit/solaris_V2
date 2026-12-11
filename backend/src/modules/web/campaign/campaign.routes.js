const express = require('express');
const controller = require('./campaign.controller');

const router = express.Router();

router.get('/', controller.getCampaigns);
router.post('/', controller.createCampaign);
router.put('/:campaignId', controller.updateCampaign);
router.delete('/:campaignId', controller.deleteCampaign);
router.post('/:campaignId/next-assignee', controller.getNextAssignee);

module.exports = router;
