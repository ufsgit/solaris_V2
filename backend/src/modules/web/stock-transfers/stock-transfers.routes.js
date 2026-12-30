const express = require('express');
const controller = require('./stock-transfers.controller');

const router = express.Router();

router.get('/', controller.getStockTransfers);
router.get('/:id', controller.getStockTransferById);
router.post('/', controller.createStockTransfer);
router.put('/:id', controller.updateStockTransfer);
router.delete('/:id', controller.deleteStockTransfer);

module.exports = router;
