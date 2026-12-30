const express = require('express');
const controller = require('./solar-plant-bundles.controller');

const router = express.Router();

router.get('/', controller.getSolarPlantBundles);
router.get('/:id', controller.getSolarPlantBundleById);
router.post('/', controller.createSolarPlantBundle);
router.put('/:id', controller.updateSolarPlantBundle);
router.delete('/:id', controller.deleteSolarPlantBundle);

module.exports = router;
