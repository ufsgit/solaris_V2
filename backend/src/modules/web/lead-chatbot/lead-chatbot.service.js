const https = require('https');
const axios = require('axios');
const { pool } = require('../../../../db');
const { parseJsonField, withTransaction } = require('../../../utils/sp.util');
const { decryptToken } = require('../../../utils/crypto.util');
const { splitPhoneNumber } = require('../../../utils/phone.util');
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
  const [rows] = await pool.query(
    `WITH ranked AS (
       SELECT
         c.lead_id,
         c.conversation_id,
         c.channel,
         c.last_message_at,
         c.last_message_preview,
         SUM(c.unread_count) OVER (PARTITION BY c.lead_id) AS total_unread,
         ROW_NUMBER() OVER (
           PARTITION BY c.lead_id
           ORDER BY c.last_message_at DESC, c.conversation_id DESC
         ) AS rn
       FROM conversations c
       INNER JOIN leads l ON l.lead_id = c.lead_id
       WHERE l.company_id = ?
         AND l.is_deleted = 0
     )
     SELECT
       lead_id,
       total_unread,
       conversation_id AS latest_conversation_id,
       channel AS latest_channel,
       last_message_at,
       last_message_preview
     FROM ranked
     WHERE rn = 1`,
    [companyId]
  );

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
  let selectedConvId = conversationId ? Number(conversationId) : null;

  if (!selectedConvId) {
    const [latestRows] = await pool.query(
      `SELECT c.conversation_id
       FROM conversations c
       INNER JOIN leads l ON l.lead_id = c.lead_id
       WHERE c.lead_id = ?
         AND l.company_id = ?
         AND l.is_deleted = 0
       ORDER BY c.last_message_at DESC
       LIMIT 1`,
      [leadId, user.companyId]
    );
    selectedConvId = latestRows[0]?.conversation_id || null;
  }

  const [convRows] = await pool.query(
    `SELECT
       c.conversation_id,
       c.lead_id,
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
     INNER JOIN leads l ON l.lead_id = c.lead_id
     LEFT JOIN users u ON u.user_id = c.assigned_to
     WHERE c.lead_id = ?
       AND l.company_id = ?
       AND l.is_deleted = 0
     ORDER BY c.last_message_at DESC`,
    [leadId, user.companyId]
  );

  let msgRows = [];
  if (selectedConvId) {
    const [rows] = await pool.query(
      `SELECT
         m.message_id,
         m.conversation_id,
         m.direction,
         m.sender_type,
         m.sent_by,
         u.user_name AS sent_by_name,
         m.content,
         m.media_url,
         m.message_type,
         m.status,
         m.wa_message_id,
         m.metadata,
         m.sent_at
       FROM messages m
       INNER JOIN conversations c ON c.conversation_id = m.conversation_id
       INNER JOIN leads l ON l.lead_id = c.lead_id
       LEFT JOIN users u ON u.user_id = m.sent_by
       WHERE m.conversation_id = ?
         AND l.lead_id = ?
         AND l.company_id = ?
         AND l.is_deleted = 0
       ORDER BY m.sent_at ASC, m.message_id ASC
       LIMIT ? OFFSET ?`,
      [selectedConvId, leadId, user.companyId, safeLimit, safeOffset]
    );
    msgRows = rows;
  }

  const conversations = convRows.map(mapConversationItem);
  const messages = msgRows.map(mapMessageItem);
  const activeConversationId =
    (messages[0]?.conversationId ?? selectedConvId ?? conversations[0]?.conversationId) || null;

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

async function inboundLeadChatbotSync({
  companyId,
  channel,
  socialAccountId = null,
  widgetId = null,
  phone,
  leadName = '',
  content = '',
  mediaUrl = null,
  messageType = 'text',
  waMessageId = null,
  metadata = null,
}) {
  const safePhone = String(phone || '').slice(0, 20);
  const trimmedWaId =
    typeof waMessageId === 'string' && waMessageId.trim() ? waMessageId.trim() : null;

  if (trimmedWaId) {
    const [dups] = await pool.query(
      `SELECT m.message_id, m.conversation_id, c.lead_id
       FROM messages m
       INNER JOIN conversations c ON c.conversation_id = m.conversation_id
       WHERE m.wa_message_id = ?
       LIMIT 1`,
      [trimmedWaId]
    );
    if (dups.length > 0) {
      return {
        is_duplicate: 1,
        is_new_lead: 0,
        lead_id: dups[0].lead_id,
        conversation_id: dups[0].conversation_id,
        message_id: dups[0].message_id,
        assigned_to: null,
      };
    }
  }

  return withTransaction(async (conn) => {
    const [existingLeads] = await conn.query(
      `SELECT lead_id, assigned_to
       FROM leads
       WHERE company_id = ?
         AND is_deleted = 0
         AND (
           phone = ?
           OR CONCAT(REPLACE(IFNULL(country_code, ''), '+', ''), IFNULL(phone, '')) = ?
         )
       ORDER BY (phone = ?) DESC, lead_id ASC
       LIMIT 1`,
      [companyId, safePhone, safePhone, safePhone]
    );

    let leadId = existingLeads[0]?.lead_id || null;
    let assignedTo = existingLeads[0]?.assigned_to ?? null;
    let isNewLead = 0;

    if (!leadId) {
      isNewLead = 1;

      const [[companyRow]] = await conn.query(
        'SELECT company_name FROM companies WHERE company_id = ? LIMIT 1',
        [companyId]
      );
      const [[userRow]] = await conn.query(
        `SELECT user_id, user_name
         FROM users
         WHERE is_deleted = 0 AND is_active = 1
         ORDER BY (company_id = ?) DESC, user_id ASC
         LIMIT 1`,
        [companyId]
      );
      let statusRow = null;

      let campaignId = null;
      if (socialAccountId) {
        const [[saRow]] = await conn.query(
          `SELECT campaign_id
           FROM social_accounts
           WHERE social_account_id = ? AND is_deleted = 0
           LIMIT 1`,
          [socialAccountId]
        );
        campaignId = saRow?.campaign_id || null;
      }

      let sourceId = null;
      let sourceName = null;
      let priorityId = null;
      let priorityName = null;
      let enquiryForJson = null;
      let branchId = null;
      let branchName = null;
      let departmentId = null;
      let departmentName = null;
      let assignedToName = null;

      if (campaignId) {
        const [[campaign]] = await conn.query(
          `SELECT
             source_id, source_name,
             status_id,
             priority_id, priority_name,
             enquiry_for_id, enquiry_for_name,
             branch_id, branch_name,
             department_id, department_name,
             user_id, user_name, last_assigned_user_id
           FROM campaigns
           WHERE campaign_id = ? AND is_deleted = 0 AND is_active = 1
           LIMIT 1`,
          [campaignId]
        );

        if (campaign) {
          if (campaign.status_id) {
            const [[campaignStatusRow]] = await conn.query(
              `SELECT status_id, status_name, is_follow, color, status_type_id, status_type_name
               FROM status
               WHERE status_id = ? AND is_deleted = 0
               LIMIT 1`,
              [campaign.status_id]
            );
            statusRow = campaignStatusRow || null;
          }
          sourceId = campaign.source_id ?? null;
          sourceName = campaign.source_name || null;
          priorityId = campaign.priority_id ?? null;
          priorityName = campaign.priority_name || null;
          if (campaign.enquiry_for_id || campaign.enquiry_for_name) {
            enquiryForJson = JSON.stringify([
              { id: campaign.enquiry_for_id ?? null, name: campaign.enquiry_for_name || '' },
            ]);
          }
          branchId = campaign.branch_id ?? null;
          branchName = campaign.branch_name || null;
          departmentId = campaign.department_id ?? null;
          departmentName = campaign.department_name || null;
          assignedTo = campaign.user_id ?? null;
          assignedToName = campaign.user_name || null;

          if (!assignedTo) {
            const conds = ['is_deleted = 0', 'is_active = 1'];
            const params = [];
            if (departmentId) {
              conds.push('department_id = ?');
              params.push(departmentId);
            }
            if (branchId) {
              conds.push('branch_id = ?');
              params.push(branchId);
            }

            let nextUser = null;
            if (campaign.last_assigned_user_id) {
              const [afterRows] = await conn.query(
                `SELECT user_id, user_name
                 FROM users
                 WHERE ${conds.join(' AND ')} AND user_id > ?
                 ORDER BY user_id ASC
                 LIMIT 1`,
                [...params, campaign.last_assigned_user_id]
              );
              nextUser = afterRows[0] || null;
            }
            if (!nextUser) {
              const [wrapRows] = await conn.query(
                `SELECT user_id, user_name
                 FROM users
                 WHERE ${conds.join(' AND ')}
                 ORDER BY user_id ASC
                 LIMIT 1`,
                params
              );
              nextUser = wrapRows[0] || null;
            }

            if (nextUser) {
              assignedTo = nextUser.user_id;
              assignedToName = nextUser.user_name || null;
              await conn.query(
                'UPDATE campaigns SET last_assigned_user_id = ? WHERE campaign_id = ?',
                [assignedTo, campaignId]
              );
            }
          }
        }
      }

      if (!statusRow) {
        const [[defaultStatusRow]] = await conn.query(
          `SELECT status_id, status_name, is_follow, color, status_type_id, status_type_name
           FROM status
           WHERE is_deleted = 0 AND is_active = 1 AND view_in_id = 1
           ORDER BY sequence ASC, status_id ASC
           LIMIT 1`
        );
        statusRow = defaultStatusRow || null;
      }

      if (!sourceName) {
        sourceName = channel;
      }

      const resolvedName = String(leadName || '').trim() || safePhone;
      const shouldSplitPhone = channel === 'whatsapp' || safePhone.startsWith('+');
      const { countryCode, phone: localPhone } = shouldSplitPhone
        ? splitPhoneNumber(safePhone)
        : { countryCode: null, phone: safePhone.slice(0, 20) };
      const [leadInsert] = await conn.query(
        `INSERT INTO leads (
           lead_name, country_code, phone,
           source_id, source_name,
           priority_id, priority_name,
           enquiry_for,
           assigned_to, assigned_to_name, user_list,
           company_id, company_name,
           branch_id, branch_name,
           department_id, department_name,
           status_id, status_name, is_follow, color, status_type_id, status_type_name,
           created_by_user_id, created_by_user_name, is_deleted
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [
          resolvedName,
          countryCode,
          localPhone || safePhone.slice(0, 20),
          sourceId,
          sourceName,
          priorityId,
          priorityName,
          enquiryForJson,
          assignedTo,
          assignedToName,
          assignedTo ? String(assignedTo) : null,
          companyId,
          companyRow?.company_name || null,
          branchId,
          branchName,
          departmentId,
          departmentName,
          statusRow?.status_id ?? null,
          statusRow?.status_name || 'none',
          statusRow ? (Number(statusRow.is_follow) === 1 ? 1 : 0) : 0,
          statusRow?.color || '#007bff',
          statusRow?.status_type_id ?? null,
          statusRow?.status_type_name ?? null,
          userRow?.user_id || 1,
          userRow?.user_name || 'Admin',
        ]
      );
      leadId = leadInsert.insertId;
    }

    const [activeConvs] = await conn.query(
      `SELECT conversation_id
       FROM conversations
       WHERE lead_id = ? AND channel = ? AND status IN ('open', 'pending')
       ORDER BY last_message_at DESC
       LIMIT 1`,
      [leadId, channel]
    );

    let conversationId = activeConvs[0]?.conversation_id || null;
    if (!conversationId) {
      const [resolvedConvs] = await conn.query(
        `SELECT conversation_id
         FROM conversations
         WHERE lead_id = ? AND channel = ? AND status = 'resolved'
         ORDER BY last_message_at DESC
         LIMIT 1`,
        [leadId, channel]
      );

      if (resolvedConvs.length > 0) {
        conversationId = resolvedConvs[0].conversation_id;
        await conn.query(
          `UPDATE conversations
           SET status = 'open',
               social_account_id = IFNULL(?, social_account_id),
               widget_id = IFNULL(?, widget_id)
           WHERE conversation_id = ?`,
          [socialAccountId, widgetId, conversationId]
        );
      } else {
        const [convInsert] = await conn.query(
          `INSERT INTO conversations (
             lead_id, channel, status, assigned_to, social_account_id, widget_id
           ) VALUES (?, ?, 'open', ?, ?, ?)`,
          [leadId, channel, assignedTo, socialAccountId, widgetId]
        );
        conversationId = convInsert.insertId;
      }
    }

    const msgType = String(messageType || '').trim() || 'text';
    const serializedMeta =
      metadata === null || metadata === undefined
        ? null
        : typeof metadata === 'string'
          ? metadata
          : JSON.stringify(metadata);

    const [msgInsert] = await conn.query(
      `INSERT INTO messages (
         conversation_id, direction, sender_type, sent_by,
         content, media_url, message_type, status, wa_message_id, metadata
       ) VALUES (?, 'inbound', 'customer', NULL, ?, ?, ?, 'delivered', ?, ?)`,
      [conversationId, content, mediaUrl, msgType, trimmedWaId, serializedMeta]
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

    if (channel === 'facebook' || channel === 'whatsapp') {
      const countCol = channel === 'facebook' ? 'fb_messages_count' : 'whatsapp_messages_count';
      await conn.query(
        `UPDATE leads SET \`${countCol}\` = \`${countCol}\` + 1 WHERE lead_id = ?`,
        [leadId]
      );
    }

    return {
      is_duplicate: 0,
      is_new_lead: isNewLead,
      lead_id: leadId,
      conversation_id: conversationId,
      message_id: msgInsert.insertId,
      assigned_to: assignedTo,
    };
  });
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

          const firstRow = await inboundLeadChatbotSync({
            companyId,
            channel: 'facebook',
            socialAccountId: acc.social_account_id,
            widgetId: null,
            phone: senderPhone,
            leadName: senderName,
            content,
            mediaUrl,
            messageType,
            waMessageId: m.id,
            metadata: null,
          });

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
  inboundLeadChatbotSync,
  syncFacebookMessages,
  startFacebookSyncPolling,
  stopFacebookSyncPolling,
};
