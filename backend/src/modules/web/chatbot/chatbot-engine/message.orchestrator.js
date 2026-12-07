const { pool } = require('../../../../../db');
const { parseJsonField, withTransaction } = require('../../../../utils/sp.util');
const { emitNewMessage, emitConversationUpdated } = require('../../../../config/socket');
const { saveOutboundMessage } = require('../inbox/inbox.service');
const { sendChannelMessage } = require('../webhooks/adapters/channel.dispatcher');
const whatsappAdapter = require('../webhooks/adapters/whatsapp.adapter');
const instagramAdapter = require('../webhooks/adapters/instagram.adapter');
const {
  DEFAULT_FALLBACK_TEXT,
  normalizeContactPhone,
  buildDefaultContactName,
  selectBot,
  runFlowStep,
} = require('./flow.runner');

async function findOrCreateContact(companyId, phone, defaultName, optInSource) {
  const [existing] = await pool.query(
    'SELECT * FROM contacts WHERE company_id = ? AND phone = ? LIMIT 1',
    [companyId, phone]
  );
  if (existing.length > 0) return existing[0];

  const [insertRes] = await pool.query(
    `INSERT INTO contacts (company_id, name, phone, opted_in, opt_in_source)
     VALUES (?, ?, ?, 1, ?)
     ON DUPLICATE KEY UPDATE contact_id = LAST_INSERT_ID(contact_id)`,
    [companyId, defaultName, phone, optInSource || 'manual']
  );

  const [created] = await pool.query('SELECT * FROM contacts WHERE contact_id = ? LIMIT 1', [
    insertRes.insertId,
  ]);
  return created[0] || null;
}

async function findOrReopenConversation({
  companyId,
  contactId,
  channel,
  socialAccountId,
  widgetId,
}) {
  const [active] = await pool.query(
    `SELECT * FROM conversations
     WHERE company_id = ? AND contact_id = ? AND channel = ? AND status IN ('open', 'pending')
     ORDER BY last_message_at DESC
     LIMIT 1`,
    [companyId, contactId, channel]
  );
  if (active.length > 0) return active[0];

  const [resolved] = await pool.query(
    `SELECT conversation_id FROM conversations
     WHERE company_id = ? AND contact_id = ? AND channel = ? AND status = 'resolved'
     ORDER BY last_message_at DESC
     LIMIT 1`,
    [companyId, contactId, channel]
  );

  let conversationId;
  if (resolved.length > 0) {
    conversationId = resolved[0].conversation_id;
    await pool.query(
      `UPDATE conversations
       SET status = 'open',
           social_account_id = IFNULL(?, social_account_id),
           widget_id = IFNULL(?, widget_id)
       WHERE conversation_id = ?`,
      [socialAccountId, widgetId, conversationId]
    );
  } else {
    const [insertRes] = await pool.query(
      `INSERT INTO conversations (company_id, contact_id, channel, status, social_account_id, widget_id)
       VALUES (?, ?, ?, 'open', ?, ?)`,
      [companyId, contactId, channel, socialAccountId, widgetId]
    );
    conversationId = insertRes.insertId;
  }

  const [rows] = await pool.query('SELECT * FROM conversations WHERE conversation_id = ? LIMIT 1', [
    conversationId,
  ]);
  return rows[0] || null;
}

async function saveInboundMessage({
  conversationId,
  content,
  mediaUrl,
  messageType,
  waMessageId,
  metadata,
}) {
  const trimmedWaId =
    typeof waMessageId === 'string' && waMessageId.trim() ? waMessageId.trim() : null;

  if (trimmedWaId) {
    const [dups] = await pool.query(
      'SELECT message_id FROM messages WHERE wa_message_id = ? LIMIT 1',
      [trimmedWaId]
    );
    if (dups.length > 0) {
      return { is_duplicate: 1, message_id: dups[0].message_id };
    }
  }

  return withTransaction(async (conn) => {
    const msgType = messageType || 'text';
    const [insertRes] = await conn.query(
      `INSERT INTO messages (
         conversation_id, direction, sender_type, sent_by,
         content, media_url, message_type, status, wa_message_id, metadata
       ) VALUES (?, 'inbound', 'customer', NULL, ?, ?, ?, 'delivered', ?, ?)`,
      [
        conversationId,
        content,
        mediaUrl,
        msgType,
        trimmedWaId,
        metadata ? JSON.stringify(metadata) : null,
      ]
    );

    const preview = String(content || `[${msgType}]`).slice(0, 255);
    await conn.query(
      `UPDATE conversations
       SET last_message_at = CURRENT_TIMESTAMP,
           last_inbound_at = CURRENT_TIMESTAMP,
           last_message_preview = ?,
           unread_count = unread_count + 1
       WHERE conversation_id = ?`,
      [preview, conversationId]
    );

    return { is_duplicate: 0, message_id: insertRes.insertId };
  });
}

async function getLatestSession(companyId, contactId, channel, conversationId) {
  const [rows] = await pool.query(
    `SELECT
       s.session_id, s.chatbot_id, s.contact_id, s.conversation_id,
       s.current_node_id, s.session_data, s.started_at, s.last_activity
     FROM chatbot_sessions s
     INNER JOIN chatbots b ON b.chatbot_id = s.chatbot_id
     WHERE s.contact_id = ?
       AND b.company_id = ?
       AND b.channel = ?
       AND b.is_active = 1
       AND b.is_deleted = 0
       AND (? IS NULL OR s.conversation_id IS NULL OR s.conversation_id = ?)
     ORDER BY s.last_activity DESC
     LIMIT 1`,
    [contactId, companyId, channel, conversationId, conversationId]
  );
  return rows[0] || null;
}

async function getActiveBotsByChannel(companyId, channel) {
  const [rows] = await pool.query(
    `SELECT chatbot_id, company_id, name, trigger_keywords, flow, is_welcome, channel
     FROM chatbots
     WHERE company_id = ?
       AND channel = ?
       AND is_active = 1
       AND is_deleted = 0
     ORDER BY is_welcome DESC, chatbot_id ASC`,
    [companyId, channel]
  );
  return rows;
}

async function deleteSession(contactId, chatbotId = null, conversationId = null) {
  const conditions = ['contact_id = ?'];
  const params = [contactId];
  if (chatbotId !== null && chatbotId !== undefined) {
    conditions.push('chatbot_id = ?');
    params.push(chatbotId);
  }
  if (conversationId !== null && conversationId !== undefined) {
    conditions.push('conversation_id = ?');
    params.push(conversationId);
  }
  await pool.query(`DELETE FROM chatbot_sessions WHERE ${conditions.join(' AND ')}`, params);
}

async function upsertSession(chatbotId, contactId, conversationId, currentNodeId, sessionData) {
  const serialized = JSON.stringify(sessionData || {});
  const [existing] = await pool.query(
    `SELECT session_id FROM chatbot_sessions
     WHERE chatbot_id = ?
       AND contact_id = ?
       AND (? IS NULL OR conversation_id = ?)
     ORDER BY last_activity DESC
     LIMIT 1`,
    [chatbotId, contactId, conversationId, conversationId]
  );

  if (existing.length > 0) {
    await pool.query(
      `UPDATE chatbot_sessions
       SET current_node_id = ?, session_data = ?, last_activity = CURRENT_TIMESTAMP
       WHERE session_id = ?`,
      [currentNodeId, serialized, existing[0].session_id]
    );
  } else {
    await pool.query(
      `INSERT INTO chatbot_sessions (chatbot_id, contact_id, conversation_id, current_node_id, session_data)
       VALUES (?, ?, ?, ?, ?)`,
      [chatbotId, contactId, conversationId, currentNodeId, serialized]
    );
  }
}

async function transferConversationToHuman(conversationId, contactId, chatbotId) {
  await withTransaction(async (conn) => {
    await conn.query(
      "UPDATE conversations SET status = 'open', assigned_to = NULL WHERE conversation_id = ?",
      [conversationId]
    );

    if (chatbotId !== null && chatbotId !== undefined) {
      await conn.query(
        'DELETE FROM chatbot_sessions WHERE contact_id = ? AND chatbot_id = ?',
        [contactId, chatbotId]
      );
    } else {
      await conn.query('DELETE FROM chatbot_sessions WHERE contact_id = ?', [contactId]);
    }
  });
}

/**
 * Executes the 10-step rule-based multi-channel message workflow.
 */
async function processIncomingMessage({
  companyId,
  channel,
  socialAccount = null,
  widget = null,
  senderId,
  senderName = null,
  messageText = '',
  mediaUrl = null,
  messageType = 'text',
  waMessageId = null,
  metadata = null,
}) {
  // Channel-specific inbound preprocessing
  let resolvedText = String(messageText || '');
  if (channel === 'whatsapp' && socialAccount && waMessageId) {
    void whatsappAdapter.markAsRead(socialAccount, waMessageId);
  }
  if (channel === 'instagram' && !resolvedText && !mediaUrl && socialAccount && waMessageId) {
    resolvedText = await instagramAdapter.fetchMissingText(socialAccount, waMessageId);
  }

  // Step 2a: Normalize phone / sender ID and find or create contact
  const normalizedPhone = normalizeContactPhone(senderId, channel);
  const defaultName = senderName || buildDefaultContactName(channel, normalizedPhone);
  const optInSource = ['whatsapp', 'facebook', 'instagram', 'website'].includes(channel)
    ? channel
    : 'manual';

  const contact = await findOrCreateContact(companyId, normalizedPhone, defaultName, optInSource);
  if (!contact) {
    throw new Error('Failed to find or create contact.');
  }

  // Step 2b: Find open conversation, else reopen latest resolved, else create new
  const conversation = await findOrReopenConversation({
    companyId,
    contactId: contact.contact_id,
    channel,
    socialAccountId: socialAccount?.social_account_id || null,
    widgetId: widget?.widget_id || null,
  });

  if (!conversation) {
    throw new Error('Failed to resolve conversation.');
  }

  // Step 3: Save inbound message (with duplicate wa_message_id check) & emit Socket.IO event
  const inboundSave = await saveInboundMessage({
    conversationId: conversation.conversation_id,
    content: resolvedText,
    mediaUrl,
    messageType: messageType || 'text',
    waMessageId,
    metadata,
  });

  if (inboundSave?.is_duplicate === 1) {
    return {
      duplicate: true,
      handledBy: 'duplicate',
      conversationId: conversation.conversation_id,
      reply: null,
      buttons: [],
    };
  }

  emitNewMessage(companyId, {
    conversationId: conversation.conversation_id,
    messageId: inboundSave?.message_id || null,
    direction: 'inbound',
    senderType: 'customer',
    content: resolvedText,
    mediaUrl,
    messageType: messageType || 'text',
    channel,
    contactId: contact.contact_id,
    contactName: contact.name,
    sentAt: new Date().toISOString(),
  });

  emitConversationUpdated(companyId, {
    conversationId: conversation.conversation_id,
    status: conversation.status,
    assignedTo: conversation.assigned_to,
    channel,
    lastMessagePreview: resolvedText.slice(0, 255),
    lastMessageAt: new Date().toISOString(),
  });

  // Step 4: Human takeover gate — if assigned_to IS NOT NULL, STOP (human handles)
  if (conversation.assigned_to !== null && conversation.assigned_to !== undefined) {
    return {
      duplicate: false,
      handledBy: 'human',
      conversationId: conversation.conversation_id,
      contactId: contact.contact_id,
      reply: null,
      buttons: [],
    };
  }

  // Step 5: Load latest chatbot session + all active bots for company & channel
  const [activeSession, rawBots] = await Promise.all([
    getLatestSession(companyId, contact.contact_id, channel, conversation.conversation_id),
    getActiveBotsByChannel(companyId, channel),
  ]);

  const activeBots = rawBots.map((b) => ({
    ...b,
    trigger_keywords: parseJsonField(b.trigger_keywords, []),
    flow: parseJsonField(b.flow, { nodes: [], edges: [] }),
  }));

  // Step 6: Pick bot
  const { bot: selectedBot, resetSession } = selectBot({
    activeBots,
    activeSession,
    messageText: resolvedText,
    channel,
    forcedChatbotId: widget?.chatbot_id || null,
  });

  if (!selectedBot) {
    return {
      duplicate: false,
      handledBy: 'none',
      conversationId: conversation.conversation_id,
      contactId: contact.contact_id,
      reply: null,
      buttons: [],
    };
  }

  if (resetSession) {
    await deleteSession(
      contact.contact_id,
      activeSession?.chatbot_id || null,
      conversation.conversation_id
    );
  }

  const continuingOnSelected =
    !resetSession &&
    activeSession &&
    Number(activeSession.chatbot_id) === Number(selectedBot.chatbot_id);

  // Step 7: Run flow engine
  const stepResult = runFlowStep({
    flow: selectedBot.flow,
    currentNodeId: continuingOnSelected ? activeSession.current_node_id : null,
    sessionData: continuingOnSelected ? parseJsonField(activeSession.session_data, {}) : {},
    incomingText: resolvedText,
    isContinuingSession: Boolean(continuingOnSelected),
  });

  // Step 8: Persist or clear session (and transfer to human if needed)
  if (stepResult.action === 'transfer') {
    await transferConversationToHuman(
      conversation.conversation_id,
      contact.contact_id,
      selectedBot.chatbot_id
    );
    emitConversationUpdated(companyId, {
      conversationId: conversation.conversation_id,
      status: 'open',
      assignedTo: null,
      channel,
      transferredToHuman: true,
    });
  } else if (stepResult.deleteSession || !stepResult.nextNodeId) {
    await deleteSession(
      contact.contact_id,
      selectedBot.chatbot_id,
      conversation.conversation_id
    );
  } else {
    await upsertSession(
      selectedBot.chatbot_id,
      contact.contact_id,
      conversation.conversation_id,
      stepResult.nextNodeId,
      stepResult.sessionData || {}
    );
  }

  const replyText = stepResult.reply || DEFAULT_FALLBACK_TEXT;
  const replyButtons = stepResult.buttons || [];

  // Step 9: Send reply to channel
  const delivery = await sendChannelMessage({
    channel,
    socialAccount,
    recipient: normalizedPhone,
    text: replyText,
    buttons: replyButtons,
    messageType: replyButtons.length > 0 ? 'interactive' : 'text',
  });

  const storedContent = delivery.renderedText || replyText;
  const storedMetadata = replyButtons.length > 0 ? { buttons: replyButtons } : null;

  // Step 10: Save outbound bot message & emit Socket.IO event
  const outboundSave = await saveOutboundMessage({
    conversationId: conversation.conversation_id,
    content: storedContent,
    mediaUrl: null,
    messageType: delivery.messageType || (replyButtons.length > 0 ? 'interactive' : 'text'),
    senderType: 'bot',
    sentBy: null,
    waMessageId: delivery.waMessageId || null,
    status: delivery.status || 'sent',
    metadata: storedMetadata,
  });

  emitNewMessage(companyId, {
    conversationId: conversation.conversation_id,
    messageId: outboundSave?.message_id || null,
    direction: 'outbound',
    senderType: 'bot',
    content: storedContent,
    messageType: delivery.messageType || (replyButtons.length > 0 ? 'interactive' : 'text'),
    metadata: storedMetadata,
    channel,
    sentAt: new Date().toISOString(),
  });

  emitConversationUpdated(companyId, {
    conversationId: conversation.conversation_id,
    status: stepResult.action === 'transfer' ? 'open' : conversation.status,
    assignedTo: stepResult.action === 'transfer' ? null : conversation.assigned_to,
    channel,
    lastMessagePreview: storedContent.slice(0, 255),
    lastMessageAt: new Date().toISOString(),
  });

  return {
    duplicate: false,
    handledBy: 'bot',
    chatbotId: selectedBot.chatbot_id,
    conversationId: conversation.conversation_id,
    contactId: contact.contact_id,
    reply: replyText,
    buttons: replyButtons,
    action: stepResult.action,
    nextNodeId: stepResult.nextNodeId,
  };
}

module.exports = {
  processIncomingMessage,
};
