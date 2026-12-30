const express = require('express');
const controller = require('./payments.controller');

const router = express.Router();

router.get('/', controller.getPayments);
router.get('/:id', controller.getPaymentById);
router.post('/', controller.createPayment);
router.put('/:id', controller.updatePayment);
router.delete('/:id', controller.deletePayment);

module.exports = router;
