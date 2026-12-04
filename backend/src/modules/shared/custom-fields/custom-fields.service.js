const { pool } = require('../../../../db');

function mapFieldRow(r) {
  const csv = typeof r.optionsCsv === 'string' ? r.optionsCsv : '';
  const options = csv
    ? csv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return {
    fieldId: r.fieldId,
    fieldName: r.fieldName,
    fieldLabel: r.fieldLabel,
    fieldType: r.fieldType,
    sectionId: r.sectionId,
    sortOrder: r.sortOrder,
    isRequired: Boolean(r.isRequired),
    isDuplicateCheck: Boolean(r.isDuplicateCheck),
    isActive: Boolean(r.isActive),
    optionsCsv: options.join(', '),
    options,
  };
}

/**
 * Fetches paginated, filtered custom fields with options via stored procedure.
 */
async function getFields({ sectionId = null, search = '', isActive = null, page = 1, limit = 10 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));

  const [results] = await pool.query('CALL custom_fields_get(?, ?, ?, ?, ?)', [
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
  isActive = true,
  optionsCsv = '',
}) {
  const cleanCsv =
    typeof optionsCsv === 'string'
      ? optionsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .join(',')
      : '';

  const [results] = await pool.query('CALL custom_fields_save(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    fieldId ? Number(fieldId) : null,
    fieldName,
    fieldLabel,
    fieldType,
    Number(sectionId),
    sortOrder === null || sortOrder === undefined ? 0 : Number(sortOrder) || 0,
    isRequired ? 1 : 0,
    isDuplicateCheck ? 1 : 0,
    isActive ? 1 : 0,
    cleanCsv,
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

module.exports = {
  getFields,
  createField,
  updateField,
  deleteField,
};
