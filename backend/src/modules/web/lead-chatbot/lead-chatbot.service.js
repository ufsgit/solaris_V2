const https = require('https');
const axios = require('axios');
const { pool } = require('../../../../db');
const { callSp, parseJsonField } = require('../../../utils/sp.util');
const { decryptToken } = require('../../../utils/crypto.util');
const {
  emitNewMessage,
  emitConversationUpdated,
  emitLeadCreated,
} = require('../../../config/socket');
const inboxService = require('../chatbot/inbox/inbox.service');

function mapConversationItem(row) {
  return {
    conversationId: row.conversation_id,
    leadId: row.lead_id,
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

function mapMessageItem(row) {
  return {
    messageId: row.message_id,
    conversationId: row.conversation_id,
    direction: row.direction,
    senderType: row.sender_type,
    sentBy: row.sent_by ?? null,
    sentByName: row.sent_by_name ?? null,
    content: row.content || '',
    mediaUrl: row.media_url || null,
    messageType: row.message_type || 'text',
    status: row.status || 'sent',
    waMessageId: row.wa_message_id || null,
    metadata: parseJsonField(row.metadata, null),
    sentAt: row.sent_at,
  };
}

async function assertLeadExists(companyId, leadId) {
  const [rows] = await pool.query(
    `SELECT lead_id, lead_name, phone, email, assigned_to
     FROM leads
     WHERE lead_id = ? AND company_id = ? AND is_deleted = 0
     LIMIT 1`,
    [leadId, companyId]
  );
  if (rows.length === 0) {
    const err = new Error('Lead not found.');
    err.statusCode = 404;
    throw err;
  }
  return rows[0];
}

async function getUnreadMap(companyId) {
  const { rows } = await callSp('sp_lead_chatbot_unread_summary', [companyId]);
  const unreadMap = {};

  for (const row of rows) {
    const leadId = Number(row.lead_id);
    if (!leadId) continue;
    unreadMap[leadId] = {
      leadId,
      totalUnread: Number(row.total_unread || 0),
      latestConversationId: Number(row.latest_conversation_id) || null,
      latestChannel: row.latest_channel || null,
      lastMessageAt: row.last_message_at || null,
      lastMessagePreview: row.last_message_preview || '',
    };
  }

  return unreadMap;
}

async function getLeadMessages(user, leadId, { conversationId = null, limit = 100, offset = 0 } = {}) {
  await assertLeadExists(user.companyId, leadId);

  const safeLimit = Math.min(500, Math.max(1, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const convIdParam = conversationId ? Number(conversationId) : null;

  const { sets } = await callSp('sp_lead_chatbot_messages_get', [
    user.companyId,
    leadId,
    convIdParam,
    safeLimit,
    safeOffset,
  ]);

  const conversations = (sets[0] || []).map(mapConversationItem);
  const messages = (sets[1] || []).map(mapMessageItem);
  const activeConversationId =
    (messages[0]?.conversationId ?? convIdParam ?? conversations[0]?.conversationId) || null;

  return {
    leadId: Number(leadId),
    activeConversationId,
    conversations,
    messages,
  };
}

async function resolveConversationForLead(companyId, leadId, conversationId = null) {
  await assertLeadExists(companyId, leadId);

  if (conversationId) {
    const [rows] = await pool.query(
      `SELECT c.conversation_id
       FROM conversations c
       INNER JOIN leads l ON l.lead_id = c.lead_id
       WHERE c.conversation_id = ? AND c.lead_id = ? AND l.company_id = ? AND l.is_deleted = 0
       LIMIT 1`,
      [conversationId, leadId, companyId]
    );
    if (rows.length === 0) {
      const err = new Error('Conversation not found for this lead.');
      err.statusCode = 404;
      throw err;
    }
    return rows[0].conversation_id;
  }

  const [rows] = await pool.query(
    `SELECT c.conversation_id
     FROM conversations c
     INNER JOIN leads l ON l.lead_id = c.lead_id
     WHERE c.lead_id = ? AND l.company_id = ? AND l.is_deleted = 0
     ORDER BY c.last_message_at DESC, c.conversation_id DESC
     LIMIT 1`,
    [leadId, companyId]
  );

  if (rows.length === 0) {
    const err = new Error('No chat conversation found for this lead.');
    err.statusCode = 404;
    throw err;
  }

  return rows[0].conversation_id;
}

async function replyToLeadChat(user, leadId, payload = {}) {
  const conversationId = await resolveConversationForLead(
    user.companyId,
    leadId,
    payload.conversationId ? Number(payload.conversationId) : null
  );

  return inboxService.sendAgentReply(user, conversationId, payload);
}

async function markLeadChatRead(user, leadId, conversationId = null) {
  await assertLeadExists(user.companyId, leadId);

  const conditions = ['c.lead_id = ?', 'l.company_id = ?', 'l.is_deleted = 0'];
  const params = [leadId, user.companyId];

  if (conversationId) {
    conditions.push('c.conversation_id = ?');
    params.push(Number(conversationId));
  }

  const [affectedRows] = await pool.query(
    `SELECT c.conversation_id, c.channel, c.status, c.assigned_to
     FROM conversations c
     INNER JOIN leads l ON l.lead_id = c.lead_id
     WHERE ${conditions.join(' AND ')} AND c.unread_count > 0`,
    params
  );

  await pool.query(
    `UPDATE conversations c
     INNER JOIN leads l ON l.lead_id = c.lead_id
     SET c.unread_count = 0
     WHERE ${conditions.join(' AND ')}`,
    params
  );

  for (const conv of affectedRows) {
    emitConversationUpdated(user.companyId, {
      conversationId: conv.conversation_id,
      leadId: Number(leadId),
      status: conv.status,
      assignedTo: conv.assigned_to ?? null,
      unreadCount: 0,
      channel: conv.channel,
    });
  }

  return {
    leadId: Number(leadId),
    markedCount: affectedRows.length,
  };
}

async function convertChatToLead(user, { conversationId, leadId = null, leadData = null }) {
  if (leadId) {
    await assertLeadExists(user.companyId, Number(leadId));
  }

  const converted = await inboxService.convertContactToLead(user, conversationId, {
    leadId: leadId ? Number(leadId) : null,
  });

  const targetLeadId = converted.leadId;

  if (leadData && typeof leadData === 'object') {
    const updates = [];
    const params = [];

    if (typeof leadData.leadName === 'string' && leadData.leadName.trim()) {
      updates.push('lead_name = ?');
      params.push(leadData.leadName.trim());
    }
    if (leadData.email !== undefined) {
      updates.push('email = ?');
      params.push(leadData.email ? String(leadData.email).trim() : null);
    }
    if (typeof leadData.phone === 'string' && leadData.phone.trim()) {
      updates.push('phone = ?');
      params.push(leadData.phone.trim().slice(0, 20));
    }
    if (leadData.remarks !== undefined) {
      updates.push('remarks = ?');
      params.push(leadData.remarks ? String(leadData.remarks).trim() : null);
    }
    if (leadData.assignedTo !== undefined) {
      updates.push('assigned_to = ?');
      params.push(leadData.assignedTo ? Number(leadData.assignedTo) : null);
      if (leadData.assignedToName !== undefined) {
        updates.push('assigned_to_name = ?');
        params.push(leadData.assignedToName ? String(leadData.assignedToName).trim() : null);
      }
    }

    if (updates.length > 0) {
      await pool.query(
        `UPDATE leads
         SET ${updates.join(', ')}
         WHERE lead_id = ? AND company_id = ? AND is_deleted = 0`,
        [...params, targetLeadId, user.companyId]
      );
    }

    if (leadData.assignedTo !== undefined) {
      await pool.query(
        'UPDATE conversations SET assigned_to = ? WHERE conversation_id = ?',
        [leadData.assignedTo ? Number(leadData.assignedTo) : null, conversationId]
      );
    }
  }

  return {
    contactId: converted.contactId,
    leadId: targetLeadId,
    conversationId: Number(conversationId),
  };
}

let isFacebookSyncRunning = false;
let facebookSyncTimer = null;
const fbLastUpdatedByConv = new Map();
const fbKnownMsgIds = new Set();
const fbGraphHttp = axios.create({
  timeout: 6000,
  httpsAgent: new https.Agent({ keepAlive: true, maxSockets: 6 }),
});

function rememberFbMessageId(id) {
  if (!id) return;
  fbKnownMsgIds.add(id);
  if (fbKnownMsgIds.size > 5000) {
    const first = fbKnownMsgIds.values().next().value;
    if (first) fbKnownMsgIds.delete(first);
  }
}

function resolveFbAttachment(msg) {
  const first = Array.isArray(msg?.attachments?.data) ? msg.attachments.data[0] : null;
  if (!first) return { mediaUrl: null, messageType: 'text' };
  const mime = String(first.mime_type || '').toLowerCase();
  const url = first.image_data?.url || first.video_data?.url || first.file_url || null;
  if (!url) return { mediaUrl: null, messageType: 'text' };
  if (mime.startsWith('image/')) return { mediaUrl: url, messageType: 'image' };
  if (mime.startsWith('video/')) return { mediaUrl: url, messageType: 'video' };
  if (mime.startsWith('audio/')) return { mediaUrl: url, messageType: 'audio' };
  return { mediaUrl: url, messageType: 'document' };
}

async function syncFacebookMessages(companyId = 1) {
  if (isFacebookSyncRunning) {
    return { synced: 0, skipped: true };
  }
  isFacebookSyncRunning = true;
  let totalSynced = 0;

  try {
    const [accounts] = await pool.query(
      `SELECT social_account_id, account_id, account_name, token
       FROM social_accounts
       WHERE platform = 'facebook'
         AND is_active = 1
         AND is_deleted = 0
         AND account_id IS NOT NULL
         AND account_id <> ''`
    );

    const version = process.env.META_GRAPH_API_VERSION || 'v21.0';

    for (const acc of accounts) {
      const decrypted = decryptToken(acc.token);
      const token =
        decrypted && !String(decrypted).startsWith('enc:v1:')
          ? decrypted
          : process.env.WLINK_PAGE_ACCESS_TOKEN || '';
      if (!token) continue;

      let conversations = [];
      try {
        const resp = await fbGraphHttp.get(
          `https://graph.facebook.com/${version}/${encodeURIComponent(acc.account_id)}/conversations`,
          {
            params: {
              fields:
                'id,updated_time,messages.limit(10){id,message,from,created_time,attachments{mime_type,file_url,image_data,video_data}}',
              limit: 10,
              access_token: token,
            },
          }
        );
        conversations = Array.isArray(resp.data?.data) ? resp.data.data : [];
      } catch (err) {
        console.warn(
          `Facebook sync skipped for ${acc.account_name}:`,
          err.response?.data?.error?.message || err.message
        );
        continue;
      }

      for (const conv of conversations) {
        const convKey = `${acc.social_account_id}:${conv.id}`;
        if (conv.updated_time && fbLastUpdatedByConv.get(convKey) === conv.updated_time) {
          continue;
        }

        const msgs = Array.isArray(conv.messages?.data)
          ? conv.messages.data.slice().reverse()
          : [];

        const candidateIds = msgs
          .filter((m) => m?.id && m?.from?.id && String(m.from.id) !== String(acc.account_id))
          .map((m) => m.id)
          .filter((id) => !fbKnownMsgIds.has(id));

        if (candidateIds.length > 0) {
          const [existingRows] = await pool.query(
            'SELECT wa_message_id FROM messages WHERE wa_message_id IN (?)',
            [candidateIds]
          );
          for (const row of existingRows) {
            rememberFbMessageId(row.wa_message_id);
          }
        }

        for (const m of msgs) {
          if (!m?.id || !m?.from?.id || String(m.from.id) === String(acc.account_id)) {
            continue;
          }
          if (fbKnownMsgIds.has(m.id)) {
            continue;
          }

          const { mediaUrl, messageType } = resolveFbAttachment(m);
          const content = m.message || '';
          if (!content && !mediaUrl) {
            rememberFbMessageId(m.id);
            continue;
          }

          const senderPhone = String(m.from.id).slice(0, 20);
          const senderName = m.from.name || `Facebook ${senderPhone}`;

          const { firstRow } = await callSp('sp_lead_chatbot_inbound_sync', [
            companyId,
            'facebook',
            acc.social_account_id,
            null,
            senderPhone,
            senderName,
            content,
            mediaUrl,
            messageType,
            m.id,
            null,
          ]);

          rememberFbMessageId(m.id);

          if (!firstRow || Number(firstRow.is_duplicate) === 1) {
            continue;
          }

          totalSynced += 1;
          const isNewLead = Number(firstRow.is_new_lead) === 1;
          const sentAt = m.created_time || new Date().toISOString();

          if (isNewLead) {
            emitLeadCreated(companyId, {
              leadId: firstRow.lead_id,
              leadName: senderName,
              phone: senderPhone,
              channel: 'facebook',
              conversationId: firstRow.conversation_id,
              assignedTo: firstRow.assigned_to ?? null,
              createdAt: sentAt,
            });
          }

          emitNewMessage(companyId, {
            conversationId: firstRow.conversation_id,
            messageId: firstRow.message_id || null,
            direction: 'inbound',
            senderType: 'customer',
            content,
            mediaUrl,
            messageType,
            channel: 'facebook',
            leadId: firstRow.lead_id,
            isNewLead,
            contactId: firstRow.lead_id,
            contactName: senderName,
            sentAt,
          });

          emitConversationUpdated(companyId, {
            conversationId: firstRow.conversation_id,
            leadId: firstRow.lead_id,
            status: 'open',
            assignedTo: firstRow.assigned_to ?? null,
            channel: 'facebook',
            lastMessagePreview: (content || `[${messageType}]`).slice(0, 255),
            lastMessageAt: sentAt,
          });
        }

        if (conv.updated_time) {
          fbLastUpdatedByConv.set(convKey, conv.updated_time);
        }
      }
    }

    return { synced: totalSynced, skipped: false };
  } finally {
    isFacebookSyncRunning = false;
  }
}

function startFacebookSyncPolling(intervalMs = 2000) {
  if (facebookSyncTimer) return;
  void syncFacebookMessages(1).catch((err) =>
    console.warn('Initial Facebook sync error:', err.message)
  );
  facebookSyncTimer = setInterval(() => {
    void syncFacebookMessages(1).catch((err) =>
      console.warn('Periodic Facebook sync error:', err.message)
    );
  }, intervalMs);
}

function stopFacebookSyncPolling() {
  if (facebookSyncTimer) {
    clearInterval(facebookSyncTimer);
    facebookSyncTimer = null;
  }
}

module.exports = {
  getUnreadMap,
  getLeadMessages,
  replyToLeadChat,
  markLeadChatRead,
  convertChatToLead,
  syncFacebookMessages,
  startFacebookSyncPolling,
  stopFacebookSyncPolling,
};
