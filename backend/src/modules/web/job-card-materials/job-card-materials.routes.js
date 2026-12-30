const express = require('express');
const controller = require('./job-card-materials.controller');

const router = express.Router();

router.get('/', controller.getJobCardMaterials);
router.get('/:id', controller.getJobCardMaterialById);
router.post('/', controller.createJobCardMaterial);
router.put('/:id', controller.updateJobCardMaterial);
router.delete('/:id', controller.deleteJobCardMaterial);

module.exports = router;
