const express = require('express');
const controller = require('./bom-items.controller');

const router = express.Router();

router.get('/', controller.getBomItems);
router.get('/:id', controller.getBomItemById);
router.post('/', controller.createBomItem);
router.put('/:id', controller.updateBomItem);
router.delete('/:id', controller.deleteBomItem);

module.exports = router;
