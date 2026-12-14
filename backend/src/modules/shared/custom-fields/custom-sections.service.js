const { pool } = require('../../../../db');

/**
 * Fetches paginated, filtered custom field sections via stored procedure.
 */
async function getSections({ search = '', isActive = null, page = 1, limit = 10 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));

  const [results] = await pool.query('CALL custom_field_sections_get(?, ?, ?, ?)', [
    search.trim(),
    isActive,
    safePage,
    safeLimit,
  ]);

  const rows = results[0] || [];
  const total = Number(results[1]?.[0]?.total || 0);

  return {
    data: rows.map((r) => ({
      sectionId: r.sectionId,
      sectionName: r.sectionName,
      sortOrder: r.sortOrder,
      isDeletable: r.isDeletable === undefined ? true : Boolean(r.isDeletable),
      isActive: Boolean(r.isActive),
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/**
 * Creates or updates a custom field section via stored procedure.
 */
async function saveSection({ sectionId = null, sectionName, sortOrder = 0, isActive = true }) {
  const id = sectionId ? Number(sectionId) : null;
  const order = sortOrder === null || sortOrder === undefined ? 0 : Number(sortOrder) || 0;
  const active = isActive ? 1 : 0;

  const [results] = await pool.query('CALL custom_field_sections_save(?, ?, ?, ?)', [
    id,
    sectionName,
    order,
    active,
  ]);

  const row = results[0]?.[0];
  if (!row) return null;

  return {
    sectionId: row.sectionId,
    sectionName: row.sectionName,
    sortOrder: row.sortOrder,
    isActive: Boolean(row.isActive),
  };
}

function createSection(payload) {
  return saveSection({ ...payload, sectionId: null });
}

function updateSection(sectionId, payload) {
  return saveSection({ ...payload, sectionId });
}

/**
 * Soft-deletes a custom field section via stored procedure.
 */
async function deleteSection(sectionId) {
  const [results] = await pool.query('CALL custom_field_section_delete(?)', [Number(sectionId)]);
  const affected = Number(results[0]?.[0]?.affectedRows || 0);
  return affected > 0;
}

module.exports = {
  getSections,
  createSection,
  updateSection,
  deleteSection,
};

