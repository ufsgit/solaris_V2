const express = require('express');
const controller = require('./warehouse-stock.controller');

const router = express.Router();

router.get('/', controller.getWarehouseStocks);
router.get('/:id', controller.getWarehouseStockById);
router.post('/', controller.createWarehouseStock);
router.put('/:id', controller.updateWarehouseStock);
router.delete('/:id', controller.deleteWarehouseStock);

module.exports = router;
