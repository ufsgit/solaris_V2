const { pool } = require('../../../../db');

function mapSourceRow(row) {
  if (!row) return null;
  return {
    sourceId: row.source_id,
    sourceName: row.source_name,
    sortOrder: Number(row.sort_order ?? 0),
    isActive: Boolean(row.is_active),
  };
}

/**
 * Lists non-deleted lead sources with optional search, status filter, and pagination.
 */
async function getSources({ search = '', isActive = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (search && search.trim()) {
    conditions.push('source_name LIKE ?');
    params.push(`%${search.trim()}%`);
  }
  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  const whereClause = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM lead_source WHERE ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT source_id, source_name, sort_order, is_active
     FROM lead_source
     WHERE ${whereClause}
     ORDER BY sort_order ASC, source_name ASC, source_id ASC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapSourceRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Creates a new lead source (or restores a soft-deleted row with the same name).
 */
async function createSource({ sourceName, sortOrder = 0, isActive = true }) {
  const trimmedName = String(sourceName || '').trim();
  const parsedSort = Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0;
  const activeFlag = isActive ? 1 : 0;

  const [existing] = await pool.query(
    'SELECT source_id, is_deleted FROM lead_source WHERE source_name = ? LIMIT 1',
    [trimmedName]
  );

  if (existing.length > 0) {
    if (Number(existing[0].is_deleted) === 1) {
      await pool.query(
        `UPDATE lead_source
         SET sort_order = ?, is_active = ?, is_deleted = 0
         WHERE source_id = ?`,
        [parsedSort, activeFlag, existing[0].source_id]
      );
      const [restored] = await pool.query(
        'SELECT source_id, source_name, sort_order, is_active FROM lead_source WHERE source_id = ? LIMIT 1',
        [existing[0].source_id]
      );
      return mapSourceRow(restored[0]);
    }
    const err = new Error('Source name already exists.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO lead_source (source_name, sort_order, is_active, is_deleted)
     VALUES (?, ?, ?, 0)`,
    [trimmedName, parsedSort, activeFlag]
  );

  const [rows] = await pool.query(
    'SELECT source_id, source_name, sort_order, is_active FROM lead_source WHERE source_id = ? LIMIT 1',
    [result.insertId]
  );
  return mapSourceRow(rows[0]);
}

/**
 * Updates an existing non-deleted lead source.
 */
async function updateSource(sourceId, { sourceName, sortOrder = 0, isActive = true }) {
  const id = Number(sourceId);
  const trimmedName = String(sourceName || '').trim();
  const parsedSort = Number.isFinite(Number(sortOrder)) ? Number(sortOrder) : 0;
  const activeFlag = isActive ? 1 : 0;

  const [dups] = await pool.query(
    'SELECT source_id FROM lead_source WHERE source_name = ? AND source_id <> ? LIMIT 1',
    [trimmedName, id]
  );
  if (dups.length > 0) {
    const err = new Error('Source name already exists.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `UPDATE lead_source
     SET source_name = ?, sort_order = ?, is_active = ?
     WHERE source_id = ? AND is_deleted = 0`,
    [trimmedName, parsedSort, activeFlag, id]
  );

  if (result.affectedRows === 0) return null;

  const [rows] = await pool.query(
    'SELECT source_id, source_name, sort_order, is_active FROM lead_source WHERE source_id = ? LIMIT 1',
    [id]
  );
  return mapSourceRow(rows[0]);
}

/**
 * Soft-deletes a lead source by setting is_deleted = 1.
 */
async function deleteSource(sourceId) {
  const [result] = await pool.query(
    'UPDATE lead_source SET is_deleted = 1 WHERE source_id = ? AND is_deleted = 0',
    [Number(sourceId)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getSources,
  createSource,
  updateSource,
  deleteSource,
};
