const express = require('express');
const controller = require('./solar-bundle-items.controller');

const router = express.Router();

router.get('/', controller.getSolarBundleItems);
router.get('/:id', controller.getSolarBundleItemById);
router.post('/', controller.createSolarBundleItem);
router.put('/:id', controller.updateSolarBundleItem);
router.delete('/:id', controller.deleteSolarBundleItem);

module.exports = router;
