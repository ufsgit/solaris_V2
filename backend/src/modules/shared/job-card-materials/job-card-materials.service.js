const { pool } = require('../../../../db');

function mapJobCardMaterialRow(row) {
  if (!row) return null;
  const qtyUsed = Number(row.qty_used ?? 0);
  const unitPrice = Number(row.unit_price ?? 0);
  return {
    id: row.id,
    jobCardId: Number(row.job_card_id),
    jobCardNo: row.job_card_no || '',
    itemId: Number(row.item_id),
    itemName: row.item_name || '',
    itemSku: row.item_sku || '',
    itemUnit: row.item_unit || '',
    qtyUsed: qtyUsed.toFixed(3),
    unitPrice: unitPrice.toFixed(2),
    totalCost: (qtyUsed * unitPrice).toFixed(2),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted job card materials with optional search, active filter, foreign-key filters, and pagination.
 */
async function getJobCardMaterials({
  search = '',
  isActive = null,
  jobCardId = null,
  itemId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['jcm.is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(jc.job_card_no LIKE ? OR i.name LIKE ? OR i.sku LIKE ?)');
    params.push(term, term, term);
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('jcm.is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (jobCardId !== null && jobCardId !== undefined && jobCardId !== '') {
    conditions.push('jcm.job_card_id = ?');
    params.push(Number(jobCardId));
  }

  if (itemId !== null && itemId !== undefined && itemId !== '') {
    conditions.push('jcm.item_id = ?');
    params.push(Number(itemId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM job_card_materials jcm
     LEFT JOIN job_cards jc ON jc.id = jcm.job_card_id
     LEFT JOIN items i ON i.id = jcm.item_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      jcm.id,
      jcm.job_card_id,
      jc.job_card_no,
      jcm.item_id,
      i.name AS item_name,
      i.sku AS item_sku,
      i.unit AS item_unit,
      jcm.qty_used,
      jcm.unit_price,
      jcm.is_active,
      jcm.created_at,
      jcm.updated_at
     FROM job_card_materials jcm
     LEFT JOIN job_cards jc ON jc.id = jcm.job_card_id
     LEFT JOIN items i ON i.id = jcm.item_id
     ${whereClause}
     ORDER BY jcm.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapJobCardMaterialRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted job card material by ID.
 */
async function getJobCardMaterialById(id) {
  const [rows] = await pool.query(
    `SELECT
      jcm.id,
      jcm.job_card_id,
      jc.job_card_no,
      jcm.item_id,
      i.name AS item_name,
      i.sku AS item_sku,
      i.unit AS item_unit,
      jcm.qty_used,
      jcm.unit_price,
      jcm.is_active,
      jcm.created_at,
      jcm.updated_at
     FROM job_card_materials jcm
     LEFT JOIN job_cards jc ON jc.id = jcm.job_card_id
     LEFT JOIN items i ON i.id = jcm.item_id
     WHERE jcm.id = ? AND jcm.is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapJobCardMaterialRow(rows[0]) : null;
}

async function assertReferencesExist(jobCardId, itemId) {
  const [[jcRow]] = await pool.query(
    'SELECT id FROM job_cards WHERE id = ? AND is_deleted = 0 LIMIT 1',
    [jobCardId]
  );
  if (!jcRow) {
    const err = new Error('Selected job card was not found.');
    err.statusCode = 400;
    throw err;
  }

  const [[itemRow]] = await pool.query(
    'SELECT id FROM items WHERE id = ? AND is_deleted = 0 LIMIT 1',
    [itemId]
  );
  if (!itemRow) {
    const err = new Error('Selected item was not found.');
    err.statusCode = 400;
    throw err;
  }
}

async function assertNoDuplicateMaterial(jobCardId, itemId, excludeId = null) {
  const query = excludeId
    ? 'SELECT id FROM job_card_materials WHERE job_card_id = ? AND item_id = ? AND is_deleted = 0 AND id <> ? LIMIT 1'
    : 'SELECT id FROM job_card_materials WHERE job_card_id = ? AND item_id = ? AND is_deleted = 0 LIMIT 1';
  const params = excludeId ? [jobCardId, itemId, Number(excludeId)] : [jobCardId, itemId];
  const [rows] = await pool.query(query, params);
  if (rows.length > 0) {
    const err = new Error('This item is already added to the selected job card.');
    err.statusCode = 409;
    throw err;
  }
}

/**
 * Creates a new job card material record.
 */
async function createJobCardMaterial(payload = {}) {
  const jobCardId = Number(payload.jobCardId);
  const itemId = Number(payload.itemId);
  const qtyUsed = payload.qtyUsed !== undefined && payload.qtyUsed !== '' ? Number(payload.qtyUsed) : 0;
  const unitPrice = payload.unitPrice !== undefined && payload.unitPrice !== '' ? Number(payload.unitPrice) : 0;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
    const err = new Error('Valid jobCardId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(itemId) || itemId <= 0) {
    const err = new Error('Valid itemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(qtyUsed) || qtyUsed < 0) {
    const err = new Error('qtyUsed must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(unitPrice) || unitPrice < 0) {
    const err = new Error('unitPrice must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }

  await assertReferencesExist(jobCardId, itemId);
  await assertNoDuplicateMaterial(jobCardId, itemId);

  const [insertRes] = await pool.query(
    `INSERT INTO job_card_materials (job_card_id, item_id, qty_used, unit_price, is_active, is_deleted)
     VALUES (?, ?, ?, ?, ?, 0)`,
    [jobCardId, itemId, qtyUsed.toFixed(3), unitPrice.toFixed(2), isActive]
  );

  return getJobCardMaterialById(insertRes.insertId);
}

/**
 * Updates an existing non-deleted job card material record.
 */
async function updateJobCardMaterial(id, payload = {}) {
  const existing = await getJobCardMaterialById(id);
  if (!existing) return null;

  const jobCardId =
    payload.jobCardId !== undefined ? Number(payload.jobCardId) : existing.jobCardId;
  const itemId =
    payload.itemId !== undefined ? Number(payload.itemId) : existing.itemId;
  const qtyUsed =
    payload.qtyUsed !== undefined && payload.qtyUsed !== ''
      ? Number(payload.qtyUsed)
      : Number(existing.qtyUsed);
  const unitPrice =
    payload.unitPrice !== undefined && payload.unitPrice !== ''
      ? Number(payload.unitPrice)
      : Number(existing.unitPrice);
  const isActive =
    payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.isActive ? 1 : 0;

  if (!Number.isInteger(jobCardId) || jobCardId <= 0) {
    const err = new Error('Valid jobCardId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!Number.isInteger(itemId) || itemId <= 0) {
    const err = new Error('Valid itemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(qtyUsed) || qtyUsed < 0) {
    const err = new Error('qtyUsed must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(unitPrice) || unitPrice < 0) {
    const err = new Error('unitPrice must be a non-negative number.');
    err.statusCode = 400;
    throw err;
  }

  await assertReferencesExist(jobCardId, itemId);
  await assertNoDuplicateMaterial(jobCardId, itemId, id);

  await pool.query(
    `UPDATE job_card_materials
     SET job_card_id = ?, item_id = ?, qty_used = ?, unit_price = ?, is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [jobCardId, itemId, qtyUsed.toFixed(3), unitPrice.toFixed(2), isActive, Number(id)]
  );

  return getJobCardMaterialById(id);
}

/**
 * Soft deletes a job card material record.
 */
async function deleteJobCardMaterial(id) {
  const [result] = await pool.query(
    'UPDATE job_card_materials SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getJobCardMaterials,
  getJobCardMaterialById,
  createJobCardMaterial,
  updateJobCardMaterial,
  deleteJobCardMaterial,
};
