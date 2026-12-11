const { pool } = require('../../../../../db');
const { parseJsonField, withTransaction } = require('../../../../utils/sp.util');
const {
  normalizeTriggerKeywords,
  validateFlowGraph,
} = require('../../../../utils/flow-validator.util');
const { runFlowStep } = require('../chatbot-engine/flow.runner');
const { syncFlowQuestions } = require('../../../shared/chatbot-questions/chatbot-questions.service');

function mapChatbotRow(row) {
  if (!row) return null;
  return {
    chatbotId: row.chatbot_id,
    companyId: row.company_id,
    name: row.name,
    channel: row.channel,
    triggerKeywords: parseJsonField(row.trigger_keywords, []),
    flow: row.flow !== undefined ? parseJsonField(row.flow, { nodes: [], edges: [] }) : undefined,
    isActive: Boolean(row.is_active),
    isWelcome: Boolean(row.is_welcome),
    activeSessions: row.active_sessions !== undefined ? Number(row.active_sessions) : undefined,
    createdByUserId: row.created_by_user_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listChatbots(companyId, { channel = null, isActive = null } = {}) {
  const activeFlag =
    isActive === null || isActive === undefined || isActive === ''
      ? null
      : isActive === 'true' || isActive === true || Number(isActive) === 1
        ? 1
        : 0;

  const conditions = ['b.company_id = ?', 'b.is_deleted = 0'];
  const params = [companyId];

  if (channel) {
    conditions.push('b.channel = ?');
    params.push(channel);
  }
  if (activeFlag !== null) {
    conditions.push('b.is_active = ?');
    params.push(activeFlag);
  }

  const [rows] = await pool.query(
    `SELECT
       b.chatbot_id,
       b.company_id,
       b.name,
       b.channel,
       b.trigger_keywords,
       b.is_active,
       b.is_welcome,
       b.created_by_user_id,
       b.created_at,
       b.updated_at,
       COUNT(s.session_id) AS active_sessions
     FROM chatbots b
     LEFT JOIN chatbot_sessions s ON s.chatbot_id = b.chatbot_id
     WHERE ${conditions.join(' AND ')}
     GROUP BY b.chatbot_id
     ORDER BY b.created_at DESC`,
    params
  );

  return rows.map(mapChatbotRow);
}

async function getChatbotById(companyId, chatbotId) {
  const [rows] = await pool.query(
    `SELECT
       chatbot_id, company_id, name, trigger_keywords, flow,
       is_active, is_welcome, channel, created_by_user_id, created_at, updated_at
     FROM chatbots
     WHERE chatbot_id = ?
       AND company_id = ?
       AND is_deleted = 0
     LIMIT 1`,
    [chatbotId, companyId]
  );
  return mapChatbotRow(rows[0] || null);
}

async function createChatbot(companyId, userId, payload) {
  const keywords = normalizeTriggerKeywords(payload.triggerKeywords ?? payload.trigger_keywords);
  const channel = payload.channel;
  const flowCheck = validateFlowGraph(payload.flow || { nodes: [], edges: [] }, channel);

  if (!flowCheck.valid) {
    const err = new Error(flowCheck.errors.join(' '));
    err.statusCode = 400;
    err.details = flowCheck.errors;
    throw err;
  }

  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;
  const isWelcome = payload.isWelcome ? 1 : 0;

  const chatbotId = await withTransaction(async (conn) => {
    if (isWelcome === 1) {
      await conn.query(
        'UPDATE chatbots SET is_welcome = 0 WHERE company_id = ? AND channel = ? AND is_deleted = 0',
        [companyId, channel]
      );
    }

    const [result] = await conn.query(
      `INSERT INTO chatbots (
         company_id, name, channel, trigger_keywords, flow,
         is_active, is_welcome, created_by_user_id
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId,
        String(payload.name || '').trim(),
        channel,
        JSON.stringify(keywords),
        JSON.stringify(flowCheck.flow),
        isActive,
        isWelcome,
        userId,
      ]
    );
    return result.insertId;
  });

  await syncFlowQuestions(flowCheck.flow);
  const created = await getChatbotById(companyId, chatbotId);
  return { chatbot: created, warnings: flowCheck.warnings };
}

async function updateChatbot(companyId, chatbotId, payload) {
  const existing = await getChatbotById(companyId, chatbotId);
  if (!existing) {
    const err = new Error('Chatbot not found.');
    err.statusCode = 404;
    throw err;
  }

  const nextChannel = payload.channel || existing.channel;
  let warnings = [];
  let validatedFlow = null;

  if (payload.flow !== undefined) {
    const flowCheck = validateFlowGraph(payload.flow, nextChannel);
    if (!flowCheck.valid) {
      const err = new Error(flowCheck.errors.join(' '));
      err.statusCode = 400;
      err.details = flowCheck.errors;
      throw err;
    }
    warnings = flowCheck.warnings;
    validatedFlow = flowCheck.flow;
  }

  const hasMetadata =
    payload.name !== undefined ||
    payload.channel !== undefined ||
    payload.triggerKeywords !== undefined ||
    payload.trigger_keywords !== undefined ||
    payload.isActive !== undefined ||
    payload.isWelcome !== undefined;

  await withTransaction(async (conn) => {
    if (validatedFlow !== null) {
      await conn.query(
        'UPDATE chatbots SET flow = ? WHERE chatbot_id = ? AND company_id = ? AND is_deleted = 0',
        [JSON.stringify(validatedFlow), chatbotId, companyId]
      );
    }

    if (hasMetadata) {
      const keywords =
        payload.triggerKeywords !== undefined || payload.trigger_keywords !== undefined
          ? normalizeTriggerKeywords(payload.triggerKeywords ?? payload.trigger_keywords)
          : existing.triggerKeywords;

      const isActive =
        payload.isActive === undefined ? (existing.isActive ? 1 : 0) : payload.isActive ? 1 : 0;
      const isWelcome =
        payload.isWelcome === undefined ? (existing.isWelcome ? 1 : 0) : payload.isWelcome ? 1 : 0;
      const nextName = String(
        payload.name !== undefined ? payload.name : existing.name
      ).trim();

      if (isWelcome === 1) {
        await conn.query(
          `UPDATE chatbots
           SET is_welcome = 0
           WHERE company_id = ? AND channel = ? AND chatbot_id <> ? AND is_deleted = 0`,
          [companyId, nextChannel, chatbotId]
        );
      }

      await conn.query(
        `UPDATE chatbots
         SET name = ?, channel = ?, trigger_keywords = ?, is_active = ?, is_welcome = ?
         WHERE chatbot_id = ? AND company_id = ? AND is_deleted = 0`,
        [nextName, nextChannel, JSON.stringify(keywords), isActive, isWelcome, chatbotId, companyId]
      );
    }
  });

  if (validatedFlow) {
    await syncFlowQuestions(validatedFlow);
  }
  const updated = await getChatbotById(companyId, chatbotId);
  return { chatbot: updated, warnings };
}

async function toggleChatbotStatus(companyId, chatbotId, isActive) {
  const [result] = await pool.query(
    `UPDATE chatbots
     SET is_active = ?
     WHERE chatbot_id = ? AND company_id = ? AND is_deleted = 0`,
    [isActive ? 1 : 0, chatbotId, companyId]
  );
  if (result.affectedRows === 0) {
    const err = new Error('Chatbot not found.');
    err.statusCode = 404;
    throw err;
  }
  return getChatbotById(companyId, chatbotId);
}

async function deleteChatbot(companyId, chatbotId) {
  const [[widgetRow]] = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM website_widgets
     WHERE chatbot_id = ? AND company_id = ? AND is_deleted = 0`,
    [chatbotId, companyId]
  );
  if (Number(widgetRow?.cnt || 0) > 0) {
    const err = new Error('Unlink or delete website widgets attached to this chatbot first.');
    err.statusCode = 409;
    throw err;
  }

  await withTransaction(async (conn) => {
    await conn.query('DELETE FROM chatbot_sessions WHERE chatbot_id = ?', [chatbotId]);
    await conn.query(
      `UPDATE chatbots
       SET is_deleted = 1, is_active = 0, is_welcome = 0
       WHERE chatbot_id = ? AND company_id = ?`,
      [chatbotId, companyId]
    );
  });

  return { status: 'SUCCESS', message: 'Chatbot deleted.' };
}

/**
 * Dry-run chatbot simulator for POST /api/chatbots/:id/test.
 */
async function testChatbot(companyId, chatbotId, { message = '', currentNodeId = null, sessionData = {} } = {}) {
  const bot = await getChatbotById(companyId, chatbotId);
  if (!bot) {
    const err = new Error('Chatbot not found.');
    err.statusCode = 404;
    throw err;
  }

  const result = runFlowStep({
    flow: bot.flow,
    currentNodeId: currentNodeId || null,
    sessionData: sessionData && typeof sessionData === 'object' ? sessionData : {},
    incomingText: String(message || ''),
    isContinuingSession: Boolean(currentNodeId),
  });

  return {
    chatbotId: bot.chatbotId,
    chatbotName: bot.name,
    channel: bot.channel,
    ...result,
  };
}

module.exports = {
  listChatbots,
  getChatbotById,
  createChatbot,
  updateChatbot,
  toggleChatbotStatus,
  deleteChatbot,
  testChatbot,
};
