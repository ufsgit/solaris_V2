const express = require('express');
const itemsController = require('./items.controller');

const router = express.Router();

router.get('/', itemsController.getItems);
router.get('/companies', itemsController.getCompanies);
router.get('/:id', itemsController.getItemById);
router.post('/', itemsController.createItem);
router.put('/:id', itemsController.updateItem);
router.patch('/:id/status', itemsController.updateItemStatus);
router.delete('/:id', itemsController.deleteItem);

module.exports = router;
