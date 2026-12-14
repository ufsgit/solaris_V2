const { pool } = require('../../../../db');

async function listCategories({ search = '' } = {}) {
  const term = search ? `%${search.trim()}%` : null;
  const where = term
    ? 'is_deleted = 0 AND Document_Category_Name LIKE ?'
    : 'is_deleted = 0';
  const params = term ? [term] : [];

  const [rows] = await pool.query(
    `SELECT Document_Category_Id AS id,
            Document_Category_Name AS name,
            is_active AS isActive
     FROM document_category
     WHERE ${where}
     ORDER BY Document_Category_Id DESC`,
    params
  );
  return rows || [];
}

async function createCategory({ name }) {
  const [result] = await pool.query(
    `INSERT INTO document_category (Document_Category_Name, is_active, is_deleted)
     VALUES (?, 1, 0)`,
    [name.trim()]
  );
  return { id: result.insertId, name: name.trim(), isActive: 1 };
}

async function updateCategory(id, { name }) {
  const [result] = await pool.query(
    `UPDATE document_category
     SET Document_Category_Name = ?
     WHERE Document_Category_Id = ? AND is_deleted = 0`,
    [name.trim(), id]
  );
  return (result?.affectedRows || 0) > 0;
}

async function deleteCategory(id) {
  const [result] = await pool.query(
    `UPDATE document_category
     SET is_deleted = 1
     WHERE Document_Category_Id = ? AND is_deleted = 0`,
    [id]
  );
  return (result?.affectedRows || 0) > 0;
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
