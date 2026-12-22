const express = require('express');
const controller = require('./item-categories.controller');

const router = express.Router();

router.get('/', controller.getItemCategories);
router.post('/', controller.createItemCategory);
router.put('/:id', controller.updateItemCategory);
router.delete('/:id', controller.deleteItemCategory);

module.exports = router;
