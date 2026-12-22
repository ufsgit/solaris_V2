const express = require('express');
const controller = require('./purchase-returns.controller');

const router = express.Router();

router.get('/', controller.getPurchaseReturns);
router.get('/:id', controller.getPurchaseReturnById);
router.post('/', controller.createPurchaseReturn);
router.put('/:id', controller.updatePurchaseReturn);
router.delete('/:id', controller.deletePurchaseReturn);

module.exports = router;
