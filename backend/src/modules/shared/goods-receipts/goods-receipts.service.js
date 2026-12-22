const { pool } = require('../../../../db');

function mapGoodsReceiptRow(row) {
  return {
    id: Number(row.id),
    poId: Number(row.po_id),
    warehouseId: Number(row.warehouse_id),
    grnNumber: row.grn_number || '',
    receivedDate: row.received_date
      ? new Date(row.received_date).toISOString().slice(0, 10)
      : '',
    receivedBy: Number(row.received_by),
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  };
}

async function listGoodsReceipts() {
  const [rows] = await pool.query(
    `SELECT
       id,
       po_id,
       warehouse_id,
       grn_number,
       received_date,
       received_by,
       created_at,
       updated_at
     FROM goods_receipts
     ORDER BY id DESC`
  );
  return rows.map(mapGoodsReceiptRow);
}

async function getGoodsReceiptById(id) {
  const [rows] = await pool.query(
    `SELECT
       id,
       po_id,
       warehouse_id,
       grn_number,
       received_date,
       received_by,
       created_at,
       updated_at
     FROM goods_receipts
     WHERE id = ?`,
    [id]
  );
  if (rows.length === 0) return null;
  return mapGoodsReceiptRow(rows[0]);
}

async function createGoodsReceipt(payload) {
  const [result] = await pool.query(
    `INSERT INTO goods_receipts (
       po_id,
       warehouse_id,
       grn_number,
       received_date,
       received_by
     ) VALUES (?, ?, ?, ?, ?)`,
    [
      Number(payload.poId),
      Number(payload.warehouseId),
      payload.grnNumber.trim(),
      payload.receivedDate,
      Number(payload.receivedBy),
    ]
  );
  return getGoodsReceiptById(result.insertId);
}

async function updateGoodsReceipt(id, payload) {
  const [result] = await pool.query(
    `UPDATE goods_receipts
     SET
       po_id = ?,
       warehouse_id = ?,
       grn_number = ?,
       received_date = ?,
       received_by = ?
     WHERE id = ?`,
    [
      Number(payload.poId),
      Number(payload.warehouseId),
      payload.grnNumber.trim(),
      payload.receivedDate,
      Number(payload.receivedBy),
      id,
    ]
  );
  if (result.affectedRows === 0) return null;
  return getGoodsReceiptById(id);
}

async function deleteGoodsReceipt(id) {
  const [result] = await pool.query(
    `DELETE FROM goods_receipts WHERE id = ?`,
    [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listGoodsReceipts,
  getGoodsReceiptById,
  createGoodsReceipt,
  updateGoodsReceipt,
  deleteGoodsReceipt,
};
