const express = require('express');
const controller = require('./production-orders.controller');

const router = express.Router();

router.get('/', controller.getProductionOrders);
router.get('/:id', controller.getProductionOrderById);
router.post('/', controller.createProductionOrder);
router.put('/:id', controller.updateProductionOrder);
router.delete('/:id', controller.deleteProductionOrder);

module.exports = router;
