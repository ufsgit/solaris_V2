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
 * Lists non-deleted chatbot questions via sp_chatbot_questions_list.
 */
async function getQuestions({ search = '', isActive = null, page = 1, limit = 10 } = {}) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
  const activeFlag = isActive === null || isActive === undefined ? null : Number(isActive) ? 1 : 0;

  const [results] = await pool.query('CALL sp_chatbot_questions_list(?, ?, ?, ?)', [
    search ? search.trim() : '',
    activeFlag,
    safePage,
    safeLimit,
  ]);

  const rows = results[0] || [];
  const total = Number(results[1]?.[0]?.total || 0);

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
 * Creates a chatbot question via sp_chatbot_question_create.
 */
async function createQuestion({ name, isActive = true }) {
  const [results] = await pool.query('CALL sp_chatbot_question_create(?, ?)', [
    String(name || '').trim().slice(0, 255),
    isActive ? 1 : 0,
  ]);
  return mapQuestionRow(results[0]?.[0] || null);
}

/**
 * Updates a chatbot question via sp_chatbot_question_update.
 */
async function updateQuestion(id, { name, isActive = true }) {
  const [results] = await pool.query('CALL sp_chatbot_question_update(?, ?, ?)', [
    Number(id),
    String(name || '').trim().slice(0, 255),
    isActive ? 1 : 0,
  ]);
  return mapQuestionRow(results[0]?.[0] || null);
}

/**
 * Soft-deletes a chatbot question (sets deleted_at) via sp_chatbot_question_delete.
 */
async function deleteQuestion(id) {
  const [results] = await pool.query('CALL sp_chatbot_question_delete(?)', [Number(id)]);
  return Number(results[0]?.[0]?.affected_rows || 0) > 0;
}

/**
 * Extracts question prompts from collect_input / interactive flow nodes and upserts them via SP.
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
      await pool.query('CALL sp_chatbot_question_upsert(?)', [qName]);
    } catch (err) {
      // Ignore if SP/table has not been created yet so flow saves never fail
      if (err?.code === 'ER_SP_DOES_NOT_EXIST' || err?.code === 'ER_NO_SUCH_TABLE') {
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
