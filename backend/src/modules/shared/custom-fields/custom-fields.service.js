const { pool } = require('../../../../db');

function mapFieldRow(r) {
  let options = [];
  if (r.optionsJson) {
    try {
      const parsed = typeof r.optionsJson === 'string' ? JSON.parse(r.optionsJson) : r.optionsJson;
      if (Array.isArray(parsed)) {
        options = parsed
          .filter((o) => o && o.optionId)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
          .map((o) => ({
            optionId: Number(o.optionId),
            optionLabel: String(o.optionLabel || '').trim(),
            sortOrder: Number(o.sortOrder) || 0,
          }));
      }
    } catch {
      options = [];
    }
  }

  return {
    fieldId: r.fieldId,
    fieldName: r.fieldName,
    fieldLabel: r.fieldLabel,
    fieldType: r.fieldType,
    sectionId: r.sectionId,
    sortOrder: r.sortOrder,
    isRequired: Boolean(r.isRequired),
    isDuplicateCheck: Boolean(r.isDuplicateCheck),
    isIndexed: Boolean(r.isIndexed),
    showInLead: Boolean(r.showInLead),
    isActive: Boolean(r.isActive),
    optionsCsv: options.map((o) => o.optionLabel).join(', '),
    options,
  };
}

/**
 * Fetches paginated, filtered custom fields with options via stored procedure.
 */
async function getFields({ sectionId = null, search = '', isActive = null, page = 1, limit = 10 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));  const [results] = await pool.query('CALL custom_fields_get(?, ?, ?, ?, ?)', [
    sectionId ? Number(sectionId) : null,
    search.trim(),
    isActive,
    safePage,
    safeLimit,
  ]);

  const rows = results[0] || [];
  const total = Number(results[1]?.[0]?.total || 0);

  return {
    data: rows.map(mapFieldRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/**
 * Creates or updates a custom field (and its comma-separated options) via stored procedure.
 */
async function saveField({
  fieldId = null,
  fieldName,
  fieldLabel,
  fieldType,
  sectionId,
  sortOrder = 0,
  isRequired = false,
  isDuplicateCheck = false,
  isIndexed = false,
  showInLead = false,
  hasMultioption = false,
  isActive = true,
  options = [],
}) {
  const cleanOptions = Array.isArray(options)
    ? options
        .map((o, idx) => ({
          optionId: o?.optionId ? Number(o.optionId) : null,
          optionLabel: typeof o?.optionLabel === 'string' ? o.optionLabel.trim() : '',
          sortOrder: idx + 1,
        }))
        .filter((o) => o.optionLabel !== '')
    : [];

  const [results] = await pool.query('CALL custom_fields_save(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    fieldId ? Number(fieldId) : null,
    fieldName,
    fieldLabel,
    fieldType,
    Number(sectionId),
    sortOrder === null || sortOrder === undefined ? 0 : Number(sortOrder) || 0,
    isRequired ? 1 : 0,
    isDuplicateCheck ? 1 : 0,
    isIndexed ? 1 : 0,
    showInLead ? 1 : 0,
    hasMultioption ? 1 : 0,
    isActive ? 1 : 0,
    JSON.stringify(cleanOptions),
  ]);

  const r = results[0]?.[0];
  return r ? mapFieldRow(r) : null;
}

function createField(payload) {
  return saveField({ ...payload, fieldId: null });
}

function updateField(fieldId, payload) {
  return saveField({ ...payload, fieldId });
}

/**
 * Soft-deletes a custom field via stored procedure.
 */
async function deleteField(fieldId) {
  const [results] = await pool.query('CALL custom_fields_delete(?)', [Number(fieldId)]);
  const affected = Number(results[0]?.[0]?.affectedRows || 0);
  return affected > 0;
}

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
  getFields,
  createField,
  updateField,
  deleteField,
  getEfMappings,
  createEfMapping,
  deleteEfMapping,
};
