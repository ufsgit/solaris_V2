const express = require('express');
const goodsReceiptsController = require('./goods-receipts.controller');

const router = express.Router();

router.get('/', goodsReceiptsController.getGoodsReceipts);
router.get('/:id', goodsReceiptsController.getGoodsReceiptById);
router.post('/', goodsReceiptsController.createGoodsReceipt);
router.put('/:id', goodsReceiptsController.updateGoodsReceipt);
router.delete('/:id', goodsReceiptsController.deleteGoodsReceipt);

module.exports = router;
