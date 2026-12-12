const { pool } = require('../../../../db');

async function listEnquiryFor({ isDefault = null } = {}) {
  const [rows] = await pool.query(
    `SELECT enquiry_for_id AS id, enquiry_for_name AS name, is_default, is_active
     FROM enquiry_for
     WHERE is_deleted = 0
       AND (? IS NULL OR is_default = ?)
     ORDER BY enquiry_for_id ASC`,
    [isDefault, isDefault]
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    isDefault: Number(row.is_default) === 1,
    isActive: Number(row.is_active) === 1,
  }));
}

async function createEnquiryFor(name, isActive = true, isDefault = false) {
  const activeFlag = isActive ? 1 : 0;
  const defaultFlag = isDefault ? 1 : 0;
  const [result] = await pool.query(
    `INSERT INTO enquiry_for (enquiry_for_name, is_default, is_active, is_deleted)
     VALUES (?, ?, ?, 0)`,
    [name, defaultFlag, activeFlag]
  );
  return { id: result.insertId, name, isDefault: defaultFlag === 1, isActive: activeFlag === 1 };
}

async function updateEnquiryFor(id, name, isActive = true, isDefault = false) {
  const activeFlag = isActive ? 1 : 0;
  const defaultFlag = isDefault ? 1 : 0;
  const [result] = await pool.query(
    `UPDATE enquiry_for
     SET enquiry_for_name = ?, is_default = ?, is_active = ?
     WHERE enquiry_for_id = ? AND is_deleted = 0`,
    [name, defaultFlag, activeFlag, id]
  );

  if (result.affectedRows > 0) {
    return { id, name, isDefault: defaultFlag === 1, isActive: activeFlag === 1 };
  }

  const [rows] = await pool.query(
    `SELECT enquiry_for_id AS id, enquiry_for_name AS name, is_default, is_active
     FROM enquiry_for
     WHERE enquiry_for_id = ? AND is_deleted = 0
     LIMIT 1`,
    [id]
  );
  if (rows.length === 0) {
    return null;
  }
  return {
    id: rows[0].id,
    name: rows[0].name,
    isDefault: Number(rows[0].is_default) === 1,
    isActive: Number(rows[0].is_active) === 1,
  };
}

async function deleteEnquiryFor(id) {
  const [result] = await pool.query(
    `UPDATE enquiry_for
     SET is_deleted = 1, is_active = 0
     WHERE enquiry_for_id = ? AND is_deleted = 0`,
    [id]
  );
  return result.affectedRows > 0;
}

module.exports = {
  listEnquiryFor,
  createEnquiryFor,
  updateEnquiryFor,
  deleteEnquiryFor,
};
