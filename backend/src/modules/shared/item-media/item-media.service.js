const { pool } = require('../../../../db');

const VALID_MEDIA_TYPES = ['image', 'doc'];

function mapItemMediaRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    itemId: Number(row.item_id),
    itemName: row.item_name || '',
    itemSku: row.item_sku || '',
    mediaType: row.media_type || 'image',
    fileUrl: row.file_url || '',
    isPrimary: Boolean(row.is_primary),
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Lists non-deleted item media with optional search, mediaType, active, itemId filters, and pagination.
 */
async function getItemMedia({
  search = '',
  mediaType = '',
  isActive = null,
  itemId = null,
  page = 1,
  limit = 10,
} = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['im.is_deleted = 0'];
  const params = [];

  if (search && String(search).trim()) {
    const term = `%${String(search).trim()}%`;
    conditions.push('(i.name LIKE ? OR i.sku LIKE ? OR im.file_url LIKE ?)');
    params.push(term, term, term);
  }

  if (mediaType && VALID_MEDIA_TYPES.includes(String(mediaType).trim().toLowerCase())) {
    conditions.push('im.media_type = ?');
    params.push(String(mediaType).trim().toLowerCase());
  }

  if (isActive !== null && isActive !== undefined) {
    conditions.push('im.is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  if (itemId !== null && itemId !== undefined && itemId !== '') {
    conditions.push('im.item_id = ?');
    params.push(Number(itemId));
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM item_media im
     LEFT JOIN items i ON i.id = im.item_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT
      im.id,
      im.item_id,
      i.name AS item_name,
      i.sku AS item_sku,
      im.media_type,
      im.file_url,
      im.is_primary,
      im.sort_order,
      im.is_active,
      im.created_at,
      im.updated_at
     FROM item_media im
     LEFT JOIN items i ON i.id = im.item_id
     ${whereClause}
     ORDER BY im.sort_order ASC, im.id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapItemMediaRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Fetches a single non-deleted item media record by ID.
 */
async function getItemMediaById(id) {
  const [rows] = await pool.query(
    `SELECT
      im.id,
      im.item_id,
      i.name AS item_name,
      i.sku AS item_sku,
      im.media_type,
      im.file_url,
      im.is_primary,
      im.sort_order,
      im.is_active,
      im.created_at,
      im.updated_at
     FROM item_media im
     LEFT JOIN items i ON i.id = im.item_id
     WHERE im.id = ? AND im.is_deleted = 0
     LIMIT 1`,
    [Number(id)]
  );
  return rows.length ? mapItemMediaRow(rows[0]) : null;
}

async function assertItemExists(itemId) {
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

async function assertNoDuplicateMedia(itemId, mediaType, fileUrl, excludeId = null) {
  const query = excludeId
    ? 'SELECT id FROM item_media WHERE item_id = ? AND media_type = ? AND file_url = ? AND is_deleted = 0 AND id <> ? LIMIT 1'
    : 'SELECT id FROM item_media WHERE item_id = ? AND media_type = ? AND file_url = ? AND is_deleted = 0 LIMIT 1';
  const params = excludeId
    ? [itemId, mediaType, fileUrl, Number(excludeId)]
    : [itemId, mediaType, fileUrl];
  const [rows] = await pool.query(query, params);
  if (rows.length > 0) {
    const err = new Error('This media file already exists for the selected item.');
    err.statusCode = 409;
    throw err;
  }
}

/**
 * Creates a new item media record.
 */
async function createItemMedia(payload = {}) {
  const itemId = Number(payload.itemId);
  const mediaType = payload.mediaType
    ? String(payload.mediaType).trim().toLowerCase()
    : 'image';
  const fileUrl = typeof payload.fileUrl === 'string' ? payload.fileUrl.trim() : '';
  const isPrimary = payload.isPrimary ? 1 : 0;
  const sortOrder =
    payload.sortOrder !== undefined && payload.sortOrder !== ''
      ? Math.trunc(Number(payload.sortOrder))
      : 0;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  if (!Number.isInteger(itemId) || itemId <= 0) {
    const err = new Error('Valid itemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_MEDIA_TYPES.includes(mediaType)) {
    const err = new Error(`mediaType must be one of: ${VALID_MEDIA_TYPES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }
  if (!fileUrl) {
    const err = new Error('fileUrl is required.');
    err.statusCode = 400;
    throw err;
  }
  if (fileUrl.length > 500) {
    const err = new Error('fileUrl must not exceed 500 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(sortOrder)) {
    const err = new Error('sortOrder must be a valid integer.');
    err.statusCode = 400;
    throw err;
  }

  await assertItemExists(itemId);
  await assertNoDuplicateMedia(itemId, mediaType, fileUrl);

  if (isPrimary) {
    await pool.query(
      'UPDATE item_media SET is_primary = 0 WHERE item_id = ? AND is_deleted = 0',
      [itemId]
    );
  }

  const [insertRes] = await pool.query(
    `INSERT INTO item_media (item_id, media_type, file_url, is_primary, sort_order, is_active, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [itemId, mediaType, fileUrl, isPrimary, sortOrder, isActive]
  );

  return getItemMediaById(insertRes.insertId);
}

/**
 * Updates an existing non-deleted item media record.
 */
async function updateItemMedia(id, payload = {}) {
  const existing = await getItemMediaById(id);
  if (!existing) return null;

  const itemId =
    payload.itemId !== undefined ? Number(payload.itemId) : existing.itemId;
  const mediaType =
    payload.mediaType !== undefined
      ? String(payload.mediaType).trim().toLowerCase()
      : existing.mediaType;
  const fileUrl =
    payload.fileUrl !== undefined ? String(payload.fileUrl).trim() : existing.fileUrl;
  const isPrimary =
    payload.isPrimary !== undefined ? (payload.isPrimary ? 1 : 0) : existing.isPrimary ? 1 : 0;
  const sortOrder =
    payload.sortOrder !== undefined && payload.sortOrder !== ''
      ? Math.trunc(Number(payload.sortOrder))
      : existing.sortOrder;
  const isActive =
    payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : existing.isActive ? 1 : 0;

  if (!Number.isInteger(itemId) || itemId <= 0) {
    const err = new Error('Valid itemId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!VALID_MEDIA_TYPES.includes(mediaType)) {
    const err = new Error(`mediaType must be one of: ${VALID_MEDIA_TYPES.join(', ')}`);
    err.statusCode = 400;
    throw err;
  }
  if (!fileUrl) {
    const err = new Error('fileUrl is required.');
    err.statusCode = 400;
    throw err;
  }
  if (fileUrl.length > 500) {
    const err = new Error('fileUrl must not exceed 500 characters.');
    err.statusCode = 400;
    throw err;
  }
  if (Number.isNaN(sortOrder)) {
    const err = new Error('sortOrder must be a valid integer.');
    err.statusCode = 400;
    throw err;
  }

  await assertItemExists(itemId);
  await assertNoDuplicateMedia(itemId, mediaType, fileUrl, id);

  if (isPrimary) {
    await pool.query(
      'UPDATE item_media SET is_primary = 0 WHERE item_id = ? AND id <> ? AND is_deleted = 0',
      [itemId, Number(id)]
    );
  }

  await pool.query(
    `UPDATE item_media
     SET item_id = ?, media_type = ?, file_url = ?, is_primary = ?, sort_order = ?, is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [itemId, mediaType, fileUrl, isPrimary, sortOrder, isActive, Number(id)]
  );

  return getItemMediaById(id);
}

/**
 * Soft deletes an item media record.
 */
async function deleteItemMedia(id) {
  const [result] = await pool.query(
    'UPDATE item_media SET is_deleted = 1 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  VALID_MEDIA_TYPES,
  getItemMedia,
  getItemMediaById,
  createItemMedia,
  updateItemMedia,
  deleteItemMedia,
};
