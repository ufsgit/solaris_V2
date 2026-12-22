const goodsReceiptsService = require('../../shared/goods-receipts/goods-receipts.service');

function validatePayload(body) {
  const poId = Number(body?.poId);
  if (!Number.isInteger(poId) || poId <= 0) {
    return 'PO ID must be a positive integer.';
  }

  const warehouseId = Number(body?.warehouseId);
  if (!Number.isInteger(warehouseId) || warehouseId <= 0) {
    return 'Warehouse ID must be a positive integer.';
  }

  const grnNumber = typeof body?.grnNumber === 'string' ? body.grnNumber.trim() : '';
  if (!grnNumber) {
    return 'GRN Number is required.';
  }
  if (grnNumber.length > 100) {
    return 'GRN Number must be 100 characters or fewer.';
  }

  const receivedDate = typeof body?.receivedDate === 'string' ? body.receivedDate.trim() : '';
  if (!receivedDate) {
    return 'Received Date is required.';
  }

  const receivedBy = Number(body?.receivedBy);
  if (!Number.isInteger(receivedBy) || receivedBy <= 0) {
    return 'Received By must be a positive integer.';
  }

  return null;
}

async function getGoodsReceipts(req, res) {
  try {
    const rows = await goodsReceiptsService.listGoodsReceipts();
    return res.json({ data: rows });
  } catch (err) {
    console.error('Error fetching goods receipts:', err);
    return res.status(500).json({ message: 'Failed to load goods receipts.' });
  }
}

async function getGoodsReceiptById(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid goods receipt ID.' });
    }
    const row = await goodsReceiptsService.getGoodsReceiptById(id);
    if (!row) {
      return res.status(404).json({ message: 'Goods receipt not found.' });
    }
    return res.json({ data: row });
  } catch (err) {
    console.error('Error fetching goods receipt:', err);
    return res.status(500).json({ message: 'Failed to load goods receipt.' });
  }
}

async function createGoodsReceipt(req, res) {
  try {
    const error = validatePayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }
    const created = await goodsReceiptsService.createGoodsReceipt(req.body);
    return res.status(201).json({ data: created, message: 'Goods receipt created.' });
  } catch (err) {
    console.error('Error creating goods receipt:', err);
    return res.status(500).json({ message: 'Failed to create goods receipt.' });
  }
}

async function updateGoodsReceipt(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid goods receipt ID.' });
    }
    const error = validatePayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }
    const updated = await goodsReceiptsService.updateGoodsReceipt(id, req.body);
    if (!updated) {
      return res.status(404).json({ message: 'Goods receipt not found.' });
    }
    return res.json({ data: updated, message: 'Goods receipt updated.' });
  } catch (err) {
    console.error('Error updating goods receipt:', err);
    return res.status(500).json({ message: 'Failed to update goods receipt.' });
  }
}

async function deleteGoodsReceipt(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ message: 'Invalid goods receipt ID.' });
    }
    const deleted = await goodsReceiptsService.deleteGoodsReceipt(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Goods receipt not found.' });
    }
    return res.json({ message: 'Goods receipt deleted.' });
  } catch (err) {
    console.error('Error deleting goods receipt:', err);
    return res.status(500).json({ message: 'Failed to delete goods receipt.' });
  }
}

module.exports = {
  getGoodsReceipts,
  getGoodsReceiptById,
  createGoodsReceipt,
  updateGoodsReceipt,
  deleteGoodsReceipt,
};
