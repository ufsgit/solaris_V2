const { pool } = require('../../../../db');

async function listProcessFlows({ search = '', sourceId = null, enquiryForId = null, page = 1, limit = 50 } = {}) {
  const offset = (page - 1) * limit;
  const searchTerm = search ? `%${search.trim()}%` : null;

  const whereClauses = ['pf.is_deleted = 0'];
  const params = [];

  if (sourceId) {
    whereClauses.push('pf.source_id = ?');
    params.push(Number(sourceId));
  }
  if (enquiryForId) {
    whereClauses.push('pf.enquiry_for_id = ?');
    params.push(Number(enquiryForId));
  }
  if (searchTerm) {
    whereClauses.push('(pf.process_flow_name LIKE ? OR pf.status_name LIKE ?)');
    params.push(searchTerm, searchTerm);
  }

  const whereSql = whereClauses.join(' AND ');

  const [rows] = await pool.query(
    `SELECT pf.process_flow_id AS id,
            pf.sort_order AS \`order\`,
            pf.process_flow_name AS name,
            pf.source_id AS sourceId,
            pf.enquiry_for_id AS enquiryForId,
            pf.status_name AS status
     FROM process_flows pf
     WHERE ${whereSql}
     ORDER BY pf.sort_order ASC, pf.process_flow_id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM process_flows pf WHERE ${whereSql}`,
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

async function deleteProcessFlow(id) {
  const [result] = await pool.query(
    `UPDATE process_flows SET is_deleted = 1 WHERE process_flow_id = ? AND is_deleted = 0`,
    [id]
  );
  return (result?.affectedRows || 0) > 0;
}

module.exports = {
  listProcessFlows,
  deleteProcessFlow,
};
