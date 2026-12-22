const express = require('express');
const controller = require('./purchase-orders.controller');

const router = express.Router();

router.get('/', controller.getPurchaseOrders);
router.get('/:id', controller.getPurchaseOrderById);
router.post('/', controller.createPurchaseOrder);
router.put('/:id', controller.updatePurchaseOrder);
router.delete('/:id', controller.deletePurchaseOrder);

module.exports = router;
