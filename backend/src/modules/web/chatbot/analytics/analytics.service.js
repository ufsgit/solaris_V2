const { pool } = require('../../../../../db');
const { getChatbotById } = require('../chatbots/chatbots.service');

async function getChatbotAnalytics(companyId, chatbotId) {
  const bot = await getChatbotById(companyId, chatbotId);
  if (!bot) {
    const err = new Error('Chatbot not found.');
    err.statusCode = 404;
    throw err;
  }

  const [[summaryRows], [dropOffRows]] = await Promise.all([
    pool.query(
      `SELECT
         b.chatbot_id,
         b.name,
         b.channel,
         COUNT(s.session_id) AS active_sessions
       FROM chatbots b
       LEFT JOIN chatbot_sessions s ON s.chatbot_id = b.chatbot_id
       WHERE b.chatbot_id = ?
         AND b.company_id = ?
         AND b.is_deleted = 0
       GROUP BY b.chatbot_id`,
      [chatbotId, companyId]
    ),
    pool.query(
      `SELECT
         s.current_node_id,
         COUNT(*) AS session_count,
         MAX(s.last_activity) AS latest_activity
       FROM chatbot_sessions s
       INNER JOIN chatbots b ON b.chatbot_id = s.chatbot_id
       WHERE s.chatbot_id = ?
         AND b.company_id = ?
       GROUP BY s.current_node_id
       ORDER BY session_count DESC`,
      [chatbotId, companyId]
    ),
  ]);

  const summary = summaryRows[0] || {
    chatbot_id: bot.chatbotId,
    name: bot.name,
    channel: bot.channel,
    active_sessions: 0,
  };

  const nodeMap = new Map(
    (Array.isArray(bot.flow?.nodes) ? bot.flow.nodes : []).map((n) => [n.id, n])
  );

  return {
    chatbotId: summary.chatbot_id,
    name: summary.name,
    channel: summary.channel,
    activeSessions: Number(summary.active_sessions || 0),
    dropOffByNode: dropOffRows.map((row) => {
      const node = nodeMap.get(row.current_node_id);
      return {
        nodeId: row.current_node_id,
        nodeType: node?.type || 'unknown',
        nodeContentPreview: node?.content ? String(node.content).slice(0, 80) : '',
        sessionCount: Number(row.session_count || 0),
        latestActivity: row.latest_activity,
      };
    }),
  };
}

module.exports = {
  getChatbotAnalytics,
};
