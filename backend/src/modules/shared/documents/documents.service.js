const { pool } = require('../../../../db');

async function listDocumentTypes({ search = '', page = null, limit = null } = {}) {
  const term = search ? `%${search.trim()}%` : null;
  const where = term
    ? 'is_deleted = 0 AND (document_type_name LIKE ? OR document_category_name LIKE ?)'
    : 'is_deleted = 0';
  const params = term ? [term, term] : [];

  if (page && limit) {
    const offset = (page - 1) * limit;
    const [rows] = await pool.query(
      `SELECT document_type_id AS id,
              document_type_name AS name,
              document_category_id AS categoryId,
              document_category_name AS categoryName,
              is_active AS isActive
       FROM document_types
       WHERE ${where}
       ORDER BY document_type_id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM document_types WHERE ${where}`,
      params
    );
    const total = Number(countRows?.[0]?.total || 0);
    return {
      data: rows || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const [rows] = await pool.query(
    `SELECT document_type_id AS id,
            document_type_name AS name,
            document_category_id AS categoryId,
            document_category_name AS categoryName,
            is_active AS isActive
     FROM document_types
     WHERE ${where}
     ORDER BY document_type_id DESC`,
    params
  );
  return rows || [];
}

async function createDocumentType({ name, categoryId = null, categoryName = '' }) {
  const [result] = await pool.query(
    `INSERT INTO document_types (document_type_name, document_category_id, document_category_name, is_active, is_deleted)
     VALUES (?, ?, ?, 1, 0)`,
    [name.trim(), categoryId || null, (categoryName || '').trim()]
  );
  return {
    id: result.insertId,
    name: name.trim(),
    categoryId: categoryId || null,
    categoryName: (categoryName || '').trim(),
    isActive: 1,
  };
}

async function updateDocumentType(id, { name, categoryId = null, categoryName = '' }) {
  const [result] = await pool.query(
    `UPDATE document_types
     SET document_type_name = ?,
         document_category_id = ?,
         document_category_name = ?
     WHERE document_type_id = ? AND is_deleted = 0`,
    [name.trim(), categoryId || null, (categoryName || '').trim(), id]
  );
  return (result?.affectedRows || 0) > 0;
}

async function deleteDocumentType(id) {
  const [result] = await pool.query(
    `UPDATE document_types
     SET is_deleted = 1
     WHERE document_type_id = ? AND is_deleted = 0`,
    [id]
  );
  return (result?.affectedRows || 0) > 0;
}

module.exports = {
  listDocumentTypes,
  createDocumentType,
  updateDocumentType,
  deleteDocumentType,
};
