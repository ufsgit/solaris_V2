const express = require('express');
const controller = require('./purchase-invoices.controller');

const router = express.Router();

router.get('/', controller.getPurchaseInvoices);
router.get('/:id', controller.getPurchaseInvoiceById);
router.post('/', controller.createPurchaseInvoice);
router.put('/:id', controller.updatePurchaseInvoice);
router.delete('/:id', controller.deletePurchaseInvoice);

module.exports = router;
