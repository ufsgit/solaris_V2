const { pool } = require('../../../../../db');
const { parseJsonField, withTransaction } = require('../../../../utils/sp.util');
const { isAdminRole } = require('../../../../middleware/auth.middleware');
const { emitNewMessage, emitConversationUpdated } = require('../../../../config/socket');
const { getAccountForOutbound } = require('../social-accounts/social-accounts.service');
const { sendChannelMessage } = require('../webhooks/adapters/channel.dispatcher');

function mapConversationSummary(row) {
  return {
    conversationId: row.conversation_id,
    companyId: row.company_id,
    contactId: row.contact_id,
    contactName: row.contact_name,
    contactPhone: row.contact_phone,
    contactEmail: row.contact_email,
    leadId: row.lead_id ?? null,
    channel: row.channel,
    status: row.status,
    assignedTo: row.assigned_to ?? null,
    assignedToName: row.assigned_to_name ?? null,
    unreadCount: Number(row.unread_count || 0),
    lastMessagePreview: row.last_message_preview || '',
    lastInboundAt: row.last_inbound_at || null,
    lastMessageAt: row.last_message_at,
    isWindowOpen: Boolean(row.is_window_open),
  };
}

function assertConversationAccess(user, conversationRow) {
  if (!conversationRow) {
    const err = new Error('Conversation not found.');
    err.statusCode = 404;
    throw err;
  }

  if (isAdminRole(user.role)) return;

  const assignedTo = conversationRow.assigned_to;
  if (assignedTo !== null && assignedTo !== undefined && Number(assignedTo) !== Number(user.userId)) {
    const err = new Error('You do not have access to this conversation.');
    err.statusCode = 403;
    throw err;
  }
}

async function saveOutboundMessage({
  conversationId,
  content,
  mediaUrl = null,
  messageType = 'text',
  senderType = 'agent',
  sentBy = null,
  waMessageId = null,
  status = 'sent',
  metadata = null,
}) {
  return withTransaction(async (conn) => {
    const trimmedWaId =
      typeof waMessageId === 'string' && waMessageId.trim() ? waMessageId.trim() : null;
    const serializedMeta =
      metadata === null || metadata === undefined
        ? null
        : typeof metadata === 'string'
          ? metadata
          : JSON.stringify(metadata);

    const [insertRes] = await conn.query(
      `INSERT INTO messages (
         conversation_id, direction, sender_type, sent_by,
         content, media_url, message_type, status, wa_message_id, metadata
       ) VALUES (?, 'outbound', ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        conversationId,
        senderType,
        sentBy,
        content,
        mediaUrl,
        messageType || 'text',
        status || 'sent',
        trimmedWaId,
        serializedMeta,
      ]
    );

    const preview = String(content || `[${messageType || 'media'}]`).slice(0, 255);
    // Note: does NOT touch last_inbound_at so Meta's 24h customer window stays accurate
    await conn.query(
      `UPDATE conversations
       SET last_message_at = CURRENT_TIMESTAMP,
           last_message_preview = ?
       WHERE conversation_id = ?`,
      [preview, conversationId]
    );

    return { message_id: insertRes.insertId };
  });
}

async function listConversations(user, filters = {}) {
  const limit = Math.min(200, Math.max(1, Number(filters.limit) || 50));
  const offset = Math.max(0, Number(filters.offset) || 0);
  const isAdmin = isAdminRole(user.role);

  const conditions = ['c.company_id = ?'];
  const params = [user.companyId];

  if (!isAdmin) {
    conditions.push('(c.assigned_to IS NULL OR c.assigned_to = ?)');
    params.push(user.userId);
  }
  if (filters.status && filters.status !== 'all') {
    conditions.push('c.status = ?');
    params.push(filters.status);
  }
  if (filters.assigned === 'mine') {
    conditions.push('c.assigned_to = ?');
    params.push(user.userId);
  } else if (filters.assigned === 'unassigned') {
    conditions.push('c.assigned_to IS NULL');
  }
  if (filters.channel && filters.channel !== 'all') {
    conditions.push('c.channel = ?');
    params.push(filters.channel);
  }
  const search = typeof filters.search === 'string' ? filters.search.trim() : '';
  if (search) {
    const like = `%${search}%`;
    conditions.push('(ct.name LIKE ? OR ct.phone LIKE ?)');
    params.push(like, like);
  }

  const [rows] = await pool.query(
    `SELECT
       c.conversation_id,
       c.company_id,
       c.contact_id,
       ct.name AS contact_name,
       ct.phone AS contact_phone,
       ct.email AS contact_email,
       ct.lead_id,
       c.channel,
       c.status,
       c.assigned_to,
       u.user_name AS assigned_to_name,
       c.unread_count,
       c.last_message_preview,
       c.last_inbound_at,
       c.last_message_at,
       IF(
         c.channel = 'website'
         OR (c.last_inbound_at IS NOT NULL AND TIMESTAMPDIFF(HOUR, c.last_inbound_at, NOW()) < 24),
         1, 0
       ) AS is_window_open
     FROM conversations c
     INNER JOIN contacts ct ON ct.contact_id = c.contact_id
     LEFT JOIN users u ON u.user_id = c.assigned_to
     WHERE ${conditions.join(' AND ')}
     ORDER BY c.last_message_at DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return rows.map(mapConversationSummary);
}

async function getConversationMessages(user, conversationId, { limit = 100, offset = 0 } = {}) {
  const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);

  const [headerRows] = await pool.query(
    `SELECT
       c.conversation_id, c.channel, c.status, c.assigned_to,
       u.user_name AS assigned_to_name, c.unread_count,
       c.last_inbound_at, c.last_message_at,
       IF(
         c.channel = 'website'
         OR (c.last_inbound_at IS NOT NULL AND TIMESTAMPDIFF(HOUR, c.last_inbound_at, NOW()) < 24),
         1, 0
       ) AS is_window_open,
       ct.contact_id, ct.name AS contact_name, ct.phone AS contact_phone,
       ct.email AS contact_email, ct.tags AS contact_tags,
       ct.opted_in, ct.opt_in_source, ct.lead_id
     FROM conversations c
     INNER JOIN contacts ct ON ct.contact_id = c.contact_id
     LEFT JOIN users u ON u.user_id = c.assigned_to
     WHERE c.conversation_id = ?
       AND c.company_id = ?
     LIMIT 1`,
    [conversationId, user.companyId]
  );

  const headerRow = headerRows[0] || null;
  assertConversationAccess(user, headerRow);

  const [messageRows] = await pool.query(
    `SELECT
       m.message_id, m.conversation_id, m.direction, m.sender_type,
       m.sent_by, u.user_name AS sent_by_name,
       m.content, m.media_url, m.message_type, m.status,
       m.wa_message_id, m.metadata, m.sent_at
     FROM messages m
     INNER JOIN conversations c ON c.conversation_id = m.conversation_id
     LEFT JOIN users u ON u.user_id = m.sent_by
     WHERE m.conversation_id = ?
       AND c.company_id = ?
     ORDER BY m.sent_at ASC, m.message_id ASC
     LIMIT ? OFFSET ?`,
    [conversationId, user.companyId, safeLimit, safeOffset]
  );

  return {
    conversation: {
      conversationId: headerRow.conversation_id,
      channel: headerRow.channel,
      status: headerRow.status,
      assignedTo: headerRow.assigned_to ?? null,
      assignedToName: headerRow.assigned_to_name ?? null,
      unreadCount: Number(headerRow.unread_count || 0),
      lastInboundAt: headerRow.last_inbound_at || null,
      lastMessageAt: headerRow.last_message_at,
      isWindowOpen: Boolean(headerRow.is_window_open),
    },
    contact: {
      contactId: headerRow.contact_id,
      name: headerRow.contact_name,
      phone: headerRow.contact_phone,
      email: headerRow.contact_email,
      tags: parseJsonField(headerRow.contact_tags, []),
      optedIn: Boolean(headerRow.opted_in),
      optInSource: headerRow.opt_in_source,
      leadId: headerRow.lead_id ?? null,
    },
    messages: messageRows.map((m) => ({
      messageId: m.message_id,
      conversationId: m.conversation_id,
      direction: m.direction,
      senderType: m.sender_type,
      sentBy: m.sent_by ?? null,
      sentByName: m.sent_by_name ?? null,
      content: m.content,
      mediaUrl: m.media_url,
      messageType: m.message_type,
      status: m.status,
      waMessageId: m.wa_message_id,
      metadata: parseJsonField(m.metadata, null),
      sentAt: m.sent_at,
    })),
  };
}

async function sendAgentReply(user, conversationId, payload = {}) {
  const detail = await getConversationMessages(user, conversationId, { limit: 1, offset: 0 });
  const conv = detail.conversation;
  const contact = detail.contact;

  const messageType = payload.messageType || 'text';
  const content = typeof payload.content === 'string' ? payload.content.trim() : '';
  const mediaUrl = payload.mediaUrl || null;

  if (!content && !mediaUrl) {
    const err = new Error('Message content or media attachment is required.');
    err.statusCode = 400;
    throw err;
  }

  // Enforce Meta's 24-hour customer messaging window for WhatsApp/FB/IG
  if (
    conv.channel !== 'website' &&
    !conv.isWindowOpen &&
    messageType !== 'template'
  ) {
    const err = new Error(
      conv.channel === 'whatsapp'
        ? 'The 24-hour customer reply window has expired. Use an approved WhatsApp template message.'
        : 'The 24-hour customer reply window has expired for this conversation.'
    );
    err.statusCode = 400;
    err.code = 'MESSAGING_WINDOW_EXPIRED';
    throw err;
  }

  // Look up social_account_id stored on the conversation
  let socialAccount = null;
  if (conv.channel !== 'website') {
    const [convRows] = await pool.query(
      'SELECT social_account_id FROM conversations WHERE conversation_id = ? AND company_id = ? LIMIT 1',
      [conversationId, user.companyId]
    );
    const socialAccountId = convRows[0]?.social_account_id || null;
    socialAccount = await getAccountForOutbound(user.companyId, conv.channel, socialAccountId);
  }

  const delivery = await sendChannelMessage({
    channel: conv.channel,
    socialAccount,
    recipient: contact.phone,
    text: content,
    mediaUrl,
    messageType,
  });

  const saved = await saveOutboundMessage({
    conversationId,
    content,
    mediaUrl,
    messageType: delivery.messageType || messageType,
    senderType: 'agent',
    sentBy: user.userId,
    waMessageId: delivery.waMessageId || null,
    status: delivery.status || 'sent',
    metadata: payload.metadata || null,
  });

  const messagePayload = {
    messageId: saved?.message_id || null,
    conversationId,
    direction: 'outbound',
    senderType: 'agent',
    sentBy: user.userId,
    content,
    mediaUrl,
    messageType: delivery.messageType || messageType,
    status: delivery.status || 'sent',
    waMessageId: delivery.waMessageId || null,
    channel: conv.channel,
    sentAt: new Date().toISOString(),
  };

  emitNewMessage(user.companyId, messagePayload);
  emitConversationUpdated(user.companyId, {
    conversationId,
    status: conv.status,
    assignedTo: conv.assignedTo,
    channel: conv.channel,
    lastMessagePreview: (content || `[${messageType}]`).slice(0, 255),
    lastMessageAt: messagePayload.sentAt,
  });

  return {
    message: messagePayload,
    deliveryWarning: delivery.sent ? null : delivery.error || 'Channel delivery failed.',
  };
}

async function updateConversation(user, conversationId, payload = {}) {
  const detail = await getConversationMessages(user, conversationId, { limit: 1, offset: 0 });

  if (payload.markRead === true) {
    await pool.query(
      'UPDATE conversations SET unread_count = 0 WHERE conversation_id = ? AND company_id = ?',
      [conversationId, user.companyId]
    );
  }

  const hasStatus = payload.status !== undefined;
  const hasAssignedTo = Object.prototype.hasOwnProperty.call(payload, 'assignedTo');

  if (hasStatus || hasAssignedTo) {
    // Non-admins can only assign to themselves or unassign themselves
    if (
      hasAssignedTo &&
      payload.assignedTo !== null &&
      !isAdminRole(user.role) &&
      Number(payload.assignedTo) !== Number(user.userId)
    ) {
      const err = new Error('Agents can only assign conversations to themselves.');
      err.statusCode = 403;
      throw err;
    }

    const updateFields = [];
    const updateParams = [];

    if (hasStatus) {
      updateFields.push('status = ?');
      updateParams.push(payload.status);
    }
    if (hasAssignedTo) {
      updateFields.push('assigned_to = ?');
      updateParams.push(payload.assignedTo === null ? null : Number(payload.assignedTo));
    }

    await pool.query(
      `UPDATE conversations SET ${updateFields.join(', ')} WHERE conversation_id = ? AND company_id = ?`,
      [...updateParams, conversationId, user.companyId]
    );
  }

  const updated = await getConversationMessages(user, conversationId, { limit: 1, offset: 0 });

  emitConversationUpdated(user.companyId, {
    conversationId,
    status: updated.conversation.status,
    assignedTo: updated.conversation.assignedTo,
    assignedToName: updated.conversation.assignedToName,
    unreadCount: updated.conversation.unreadCount,
    channel: detail.conversation.channel,
  });

  return updated.conversation;
}

async function updateConversationContact(user, conversationId, payload = {}) {
  const detail = await getConversationMessages(user, conversationId, { limit: 1, offset: 0 });
  const contactId = detail.contact.contactId;

  const tags =
    payload.tags === undefined
      ? null
      : JSON.stringify(Array.isArray(payload.tags) ? payload.tags : []);
  const optedIn =
    payload.optedIn === undefined ? null : payload.optedIn ? 1 : 0;
  const trimmedName = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : null;

  await pool.query(
    `UPDATE contacts
     SET
       name = IFNULL(?, name),
       email = ?,
       tags = IFNULL(?, tags),
       opted_in = IFNULL(?, opted_in)
     WHERE contact_id = ?
       AND company_id = ?`,
    [trimmedName, payload.email ?? null, tags, optedIn, contactId, user.companyId]
  );

  const refreshed = await getConversationMessages(user, conversationId, { limit: 1, offset: 0 });
  return refreshed.contact;
}

/**
 * Links a conversation's contact to an existing Solaris V2 CRM lead or creates one from the contact.
 */
async function convertContactToLead(user, conversationId, { leadId = null, enquiryForId = null } = {}) {
  const detail = await getConversationMessages(user, conversationId, { limit: 1, offset: 0 });
  const contact = detail.contact;

  let resolvedLeadId = leadId ? Number(leadId) : null;

  if (!resolvedLeadId) {
    const [userRows] = await pool.query(
      `SELECT user_id, user_name, company_id, company_name, branch_id, branch_name, department_id, department_name
       FROM users
       WHERE user_id = ? AND company_id = ?
       LIMIT 1`,
      [user.userId, user.companyId]
    );
    const u = userRows[0];
    if (!u) {
      const err = new Error('Unable to resolve current user details for lead creation.');
      err.statusCode = 400;
      throw err;
    }

    const [insertRes] = await pool.query(
      `INSERT INTO leads (
         lead_name, phone, email, assigned_to, assigned_to_name,
         company_id, company_name, branch_id, branch_name,
         department_id, department_name, enquiry_for_id,
         created_by_user_id, created_by_user_name
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        contact.name || contact.phone,
        String(contact.phone || '').slice(0, 20),
        contact.email || null,
        u.user_id,
        u.user_name,
        u.company_id,
        u.company_name,
        u.branch_id,
        u.branch_name,
        u.department_id,
        u.department_name,
        enquiryForId ? Number(enquiryForId) : null,
        u.user_id,
        u.user_name,
      ]
    );
    resolvedLeadId = insertRes.insertId;
  }

  await pool.query(
    'UPDATE contacts SET lead_id = ? WHERE contact_id = ? AND company_id = ?',
    [resolvedLeadId, contact.contactId, user.companyId]
  );

  return {
    contactId: contact.contactId,
    leadId: resolvedLeadId,
  };
}

module.exports = {
  listConversations,
  getConversationMessages,
  saveOutboundMessage,
  sendAgentReply,
  updateConversation,
  updateConversationContact,
  convertContactToLead,
};
