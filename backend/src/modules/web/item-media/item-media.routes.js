const express = require('express');
const controller = require('./item-media.controller');

const router = express.Router();

router.get('/', controller.getItemMedia);
router.get('/:id', controller.getItemMediaById);
router.post('/', controller.createItemMedia);
router.put('/:id', controller.updateItemMedia);
router.delete('/:id', controller.deleteItemMedia);

module.exports = router;
