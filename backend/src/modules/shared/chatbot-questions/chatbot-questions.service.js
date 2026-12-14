const { pool } = require('../../../../db');

function mapQuestionRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    isActive: Boolean(row.is_active),
    deletedAt: row.deleted_at || null,
  };
}

/**
 * Lists non-deleted chatbot questions via direct parameterized SQL.
 */
async function getQuestions({ search = '', isActive = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const offset = (safePage - 1) * safeLimit;

  const conditions = ['deleted_at IS NULL'];
  const params = [];

  if (isActive !== null && isActive !== undefined) {
    conditions.push('is_active = ?');
    params.push(Number(isActive) ? 1 : 0);
  }
  if (search && search.trim()) {
    conditions.push('name LIKE ?');
    params.push(`%${search.trim()}%`);
  }

  const whereClause = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total FROM chatbot_questions WHERE ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);

  const [rows] = await pool.query(
    `SELECT id, name, is_active, deleted_at
     FROM chatbot_questions
     WHERE ${whereClause}
     ORDER BY id DESC
     LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return {
    data: rows.map(mapQuestionRow),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

/**
 * Creates a chatbot question via direct parameterized SQL.
 */
async function createQuestion({ name, isActive = true }) {
  const [result] = await pool.query(
    'INSERT INTO chatbot_questions (name, is_active, deleted_at) VALUES (?, ?, NULL)',
    [String(name || '').trim().slice(0, 255), isActive ? 1 : 0]
  );

  const [rows] = await pool.query(
    'SELECT id, name, is_active, deleted_at FROM chatbot_questions WHERE id = ? LIMIT 1',
    [result.insertId]
  );
  return mapQuestionRow(rows[0] || null);
}

/**
 * Updates a chatbot question via direct parameterized SQL.
 */
async function updateQuestion(id, { name, isActive = true }) {
  const qId = Number(id);
  const [result] = await pool.query(
    `UPDATE chatbot_questions
     SET name = ?, is_active = ?
     WHERE id = ? AND deleted_at IS NULL`,
    [String(name || '').trim().slice(0, 255), isActive ? 1 : 0, qId]
  );

  if (result.affectedRows === 0) return null;

  const [rows] = await pool.query(
    'SELECT id, name, is_active, deleted_at FROM chatbot_questions WHERE id = ? AND deleted_at IS NULL LIMIT 1',
    [qId]
  );
  return mapQuestionRow(rows[0] || null);
}

/**
 * Soft-deletes a chatbot question (sets deleted_at) via direct parameterized SQL.
 */
async function deleteQuestion(id) {
  const [result] = await pool.query(
    'UPDATE chatbot_questions SET deleted_at = NOW(), is_active = 0 WHERE id = ? AND deleted_at IS NULL',
    [Number(id)]
  );
  return result.affectedRows > 0;
}

/**
 * Extracts question prompts from collect_input / interactive flow nodes and upserts them via direct SQL.
 */
async function syncFlowQuestions(flow) {
  const nodes = Array.isArray(flow?.nodes) ? flow.nodes : [];
  const uniqueNames = new Set();

  for (const node of nodes) {
    if (!['collect_input', 'interactive'].includes(node?.type)) continue;
    const text = typeof node?.content === 'string' ? node.content.trim() : '';
    if (text) uniqueNames.add(text.slice(0, 255));
  }

  for (const qName of uniqueNames) {
    try {
      const [existing] = await pool.query(
        'SELECT id FROM chatbot_questions WHERE name = ? AND deleted_at IS NULL LIMIT 1',
        [qName]
      );
      if (existing.length === 0) {
        await pool.query(
          'INSERT INTO chatbot_questions (name, is_active, deleted_at) VALUES (?, 1, NULL)',
          [qName]
        );
      }
    } catch (err) {
      if (err?.code === 'ER_NO_SUCH_TABLE') {
        break;
      }
      console.error('Error syncing chatbot question:', err.message);
    }
  }
}

module.exports = {
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  syncFlowQuestions,
};
