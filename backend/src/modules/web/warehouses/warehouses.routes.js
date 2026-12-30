const express = require('express');
const controller = require('./warehouses.controller');

const router = express.Router();

router.get('/', controller.getWarehouses);
router.get('/:id', controller.getWarehouseById);
router.post('/', controller.createWarehouse);
router.put('/:id', controller.updateWarehouse);
router.delete('/:id', controller.deleteWarehouse);

module.exports = router;
