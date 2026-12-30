const express = require('express');
const controller = require('./bom-headers.controller');

const router = express.Router();

router.get('/', controller.getBomHeaders);
router.get('/:id', controller.getBomHeaderById);
router.post('/', controller.createBomHeader);
router.put('/:id', controller.updateBomHeader);
router.delete('/:id', controller.deleteBomHeader);

module.exports = router;
