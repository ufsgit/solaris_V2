const { pool } = require('../../../../db');

const DEFAULT_USER_ROLES = ['Admin', 'Manager', 'Operator', 'Viewer'];

function paginateRows(rows, safePage, safeLimit) {
  const total = rows.length;
  const offset = (safePage - 1) * safeLimit;
  return {
    data: rows.slice(offset, offset + safeLimit),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

async function getFallbackDropdownOptions({ type, search, safePage, safeLimit }) {
  const term = search.trim().toLowerCase();

  if (type === 'user_type') {
    const [rows] = await pool.query(
      'SELECT user_type_id AS id, user_type_name AS label FROM user_type WHERE delete_status = 0 ORDER BY user_type_id ASC'
    );
    const filtered = rows
      .filter((r) => !term || String(r.label || '').toLowerCase().includes(term))
      .map((r) => ({ id: r.id, label: r.label }));
    return paginateRows(filtered, safePage, safeLimit);
  }

  if (type === 'role') {
    const [rows] = await pool.query(
      'SELECT role_id AS id, role_name AS label FROM user_roles ORDER BY role_id ASC'
    );
    const byLower = new Map();
    for (const row of rows) {
      const label = String(row.label || '').trim();
      if (label && !byLower.has(label.toLowerCase())) {
        byLower.set(label.toLowerCase(), { id: row.id, label });
      }
    }
    let nextSyntheticId =
      rows.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1;
    for (const defaultRole of DEFAULT_USER_ROLES) {
      if (!byLower.has(defaultRole.toLowerCase())) {
        byLower.set(defaultRole.toLowerCase(), {
          id: nextSyntheticId++,
          label: defaultRole,
        });
      }
    }
    const filtered = Array.from(byLower.values()).filter(
      (r) => !term || r.label.toLowerCase().includes(term)
    );
    return paginateRows(filtered, safePage, safeLimit);
  }

  if (type === 'user_status') {
    const statusRows = [
      { id: 1, label: 'Active' },
      { id: 2, label: 'Inactive' },
    ].filter((r) => !term || r.label.toLowerCase().includes(term));
    return paginateRows(statusRows, safePage, safeLimit);
  }

  return null;
}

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

  if (!Array.isArray(results[0])) {
    const fallback = await getFallbackDropdownOptions({
      type,
      search,
      safePage,
      safeLimit,
    });
    if (fallback) {
      return fallback;
    }
  }

  const rows = Array.isArray(results[0]) ? results[0] : [];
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

