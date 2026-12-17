const { pool } = require('../../../../db');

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
    data: rows,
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
  showInProcessFlow = false,
  updateInTask = false,
  hasMultioption = false,
  hasOneValue = false,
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

  const [results] = await pool.query('CALL custom_fields_save(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', [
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
    showInProcessFlow ? 1 : 0,
    updateInTask ? 1 : 0,
    hasMultioption ? 1 : 0,
    hasOneValue ? 1 : 0,
    isActive ? 1 : 0,
    JSON.stringify(cleanOptions),
  ]);

  return results[0]?.[0] || null;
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

async function getFieldById(fieldId) {
  const [results] = await pool.query('CALL custom_fields_get_by_id(?)', [Number(fieldId)]);
  return results[0]?.[0] || null;
}

module.exports = {
  getFields,
  getFieldById,
  createField,
  updateField,
  deleteField,
};
