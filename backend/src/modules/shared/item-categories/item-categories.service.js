const { pool } = require('../../../../db');

function mapItemCategoryRow(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    name: row.name,
    companyId: row.company_id ?? null,
    isActive: Boolean(row.is_active),
  };
}

/**
 * Lists non-deleted item categories with optional search, status filter, and pagination.
 */
async function getItemCategories({ search = '', isActive = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['is_deleted = 0'];
  const params = [];

  if (search && search.trim()) {
    const trimmed = search.trim();
    conditions.push('(name LIKE ? OR CAST(id AS CHAR) LIKE ?)');
    params.push(`%${trimmed}%`, `%${trimmed}%`);
  }
  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }

  const whereClause = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM item_categories WHERE ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  const [rows] = await pool.query(
    `SELECT id, name, company_id, is_active
     FROM item_categories
     WHERE ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapItemCategoryRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

/**
 * Creates a new item category (or restores a soft-deleted row with the same name).
 */
async function createItemCategory({ name, companyId = null, isActive = true }) {
  const trimmedName = String(name || '').trim();
  const parsedCompanyId = companyId ? Number(companyId) : null;
  const activeFlag = isActive ? 1 : 0;

  const [existing] = await pool.query(
    'SELECT id, is_deleted FROM item_categories WHERE LOWER(name) = LOWER(?) LIMIT 1',
    [trimmedName]
  );

  if (existing.length > 0) {
    if (Number(existing[0].is_deleted) === 1) {
      await pool.query(
        `UPDATE item_categories
         SET name = ?, company_id = COALESCE(?, company_id), is_active = ?, is_deleted = 0
         WHERE id = ?`,
        [trimmedName, parsedCompanyId, activeFlag, existing[0].id]
      );
      const [restored] = await pool.query(
        'SELECT id, name, company_id, is_active FROM item_categories WHERE id = ? LIMIT 1',
        [existing[0].id]
      );
      return mapItemCategoryRow(restored[0]);
    }
    const err = new Error('Item category name already exists.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `INSERT INTO item_categories (name, company_id, is_active, is_deleted)
     VALUES (?, ?, ?, 0)`,
    [trimmedName, parsedCompanyId, activeFlag]
  );

  const [rows] = await pool.query(
    'SELECT id, name, company_id, is_active FROM item_categories WHERE id = ? LIMIT 1',
    [result.insertId]
  );
  return mapItemCategoryRow(rows[0]);
}

/**
 * Updates an existing non-deleted item category.
 */
async function updateItemCategory(id, { name, isActive = true }) {
  const categoryId = Number(id);
  const trimmedName = String(name || '').trim();
  const activeFlag = isActive ? 1 : 0;

  const [dups] = await pool.query(
    'SELECT id FROM item_categories WHERE LOWER(name) = LOWER(?) AND id <> ? AND is_deleted = 0 LIMIT 1',
    [trimmedName, categoryId]
  );
  if (dups.length > 0) {
    const err = new Error('Item category name already exists.');
    err.statusCode = 409;
    throw err;
  }

  const [result] = await pool.query(
    `UPDATE item_categories
     SET name = ?, is_active = ?
     WHERE id = ? AND is_deleted = 0`,
    [trimmedName, activeFlag, categoryId]
  );

  if (result.affectedRows === 0) return null;

  const [rows] = await pool.query(
    'SELECT id, name, company_id, is_active FROM item_categories WHERE id = ? LIMIT 1',
    [categoryId]
  );
  return mapItemCategoryRow(rows[0]);
}

/**
 * Soft-deletes an item category by setting is_deleted = 1.
 */
async function deleteItemCategory(id) {
  const [result] = await pool.query(
    'UPDATE item_categories SET is_deleted = 1, is_active = 0 WHERE id = ? AND is_deleted = 0',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

module.exports = {
  getItemCategories,
  createItemCategory,
  updateItemCategory,
  deleteItemCategory,
};
