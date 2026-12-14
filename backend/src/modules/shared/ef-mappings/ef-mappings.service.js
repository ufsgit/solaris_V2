const { pool } = require('../../../../db');

async function getEfMappings({ efId = null, sectionSearch = '' } = {}) {
  const where = [];
  const params = [];
  if (efId) {
    where.push('ef_id = ?');
    params.push(Number(efId));
  }
  if (sectionSearch && sectionSearch.trim()) {
    where.push('section_name LIKE ?');
    params.push(`%${sectionSearch.trim()}%`);
  }
  const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT ef_custom_field_id AS efCustomFieldId, ef_id AS efId, ef_name AS efName,
            field_id AS fieldId, field_name AS fieldName, section_id AS sectionId, section_name AS sectionName
     FROM ef_custom_fields ${whereClause}
     ORDER BY ef_name ASC, section_name ASC, field_name ASC`,
    params
  );
  return rows;
}

async function createEfMapping({ efId, efName, fieldId }) {
  const [[fieldRow]] = await pool.query(
    `SELECT cf.field_name AS fieldName, cf.section_id AS sectionId, cfs.section_name AS sectionName
     FROM custom_fields cf
     JOIN custom_field_sections cfs ON cfs.section_id = cf.section_id
     WHERE cf.field_id = ? AND cf.is_deleted = 0 LIMIT 1`,
    [Number(fieldId)]
  );
  if (!fieldRow) return null;

  const [result] = await pool.query(
    `INSERT INTO ef_custom_fields (ef_id, ef_name, field_id, field_name, section_id, section_name)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [Number(efId), efName, Number(fieldId), fieldRow.fieldName, fieldRow.sectionId, fieldRow.sectionName]
  );
  return { efCustomFieldId: result.insertId };
}

async function deleteEfMapping(id) {
  const [result] = await pool.query('DELETE FROM ef_custom_fields WHERE ef_custom_field_id = ?', [
    Number(id),
  ]);
  return result.affectedRows > 0;
}

module.exports = {
  getEfMappings,
  createEfMapping,
  deleteEfMapping,
};

