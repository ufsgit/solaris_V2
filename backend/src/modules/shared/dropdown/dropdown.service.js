const { pool } = require('../../../../db');

async function getDropdownOptions({ type, parentId = null, search = '', page = 1, limit = 20 }) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));

  const [results] = await pool.query('CALL generic_dropdown_get(?, ?, ?, ?, ?)', [
    type,
    parentId ? Number(parentId) : null,
    search.trim(),
    safePage,
    safeLimit,
  ]);

  const rows = results[0] || [];
  const total = Number(results[1]?.[0]?.total || 0);

  return {
    data: rows.map((r) => ({ ...r, id: r.id, label: r.label })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

module.exports = { getDropdownOptions };

