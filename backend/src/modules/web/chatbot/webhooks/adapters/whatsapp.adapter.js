const axios = require('axios');

function getGraphVersion() {
  return process.env.META_GRAPH_API_VERSION || 'v21.0';
}

function appendNumberedButtons(text, buttons = []) {
  if (!Array.isArray(buttons) || buttons.length === 0) return text || '';
  const options = buttons.map((b, idx) => `${idx + 1}. ${b.title}`).join('\n');
  return `${text || ''}\n\n${options}`.trim();
}

/**
 * Parses WhatsApp Cloud API webhook payload into normalized inbound messages and delivery statuses.
 */
function parseInboundWebhook(payload) {
  const messages = [];
  const statuses = [];

  const entries = Array.isArray(payload?.entry) ? payload.entry : [];
  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      const value = change?.value || {};
      const phoneId = value?.metadata?.phone_number_id || null;
      const contactsList = Array.isArray(value?.contacts) ? value.contacts : [];
      const contactProfileMap = new Map(
        contactsList.map((c) => [c.wa_id, c?.profile?.name || null])
      );

      if (Array.isArray(value.statuses)) {
        for (const st of value.statuses) {
          if (st?.id && st?.status) {
            statuses.push({
              waMessageId: st.id,
              status: st.status,
              phoneId,
            });
          }
        }
      }

      if (Array.isArray(value.messages)) {
        for (const msg of value.messages) {
          const senderId = msg.from;
          const senderName = contactProfileMap.get(senderId) || null;
          let messageType = msg.type || 'text';
          let text = '';
          let mediaUrl = null;
          let metadata = null;

          if (msg.type === 'text') {
            text = msg.text?.body || '';
          } else if (msg.type === 'interactive') {
            const btnReply = msg.interactive?.button_reply;
            const listReply = msg.interactive?.list_reply;
            text = btnReply?.id || btnReply?.title || listReply?.id || listReply?.title || '';
            metadata = { interactive: msg.interactive };
          } else if (msg.type === 'button') {
            text = msg.button?.payload || msg.button?.text || '';
          } else if (msg.type === 'location') {
            const loc = msg.location || {};
            text = loc.name || loc.address || `${loc.latitude}, ${loc.longitude}`;
            metadata = { location: loc };
          } else if (['image', 'video', 'document', 'audio', 'voice', 'sticker'].includes(msg.type)) {
            const mediaObj = msg[msg.type] || {};
            text = mediaObj.caption || mediaObj.filename || '';
            mediaUrl = mediaObj.url || mediaObj.id || null;
            metadata = { media: mediaObj };
          } else {
            messageType = 'text';
            text = '';
          }

          messages.push({
            channel: 'whatsapp',
            lookupId: phoneId,
            senderId,
            senderName,
            messageText: text,
            mediaUrl,
            messageType,
            waMessageId: msg.id || null,
            metadata,
          });
        }
      }
    }
  }

  return { messages, statuses };
}

/**
 * Automatically marks an inbound WhatsApp message as read.
 */
async function markAsRead(socialAccount, waMessageId) {
  if (!socialAccount?.phone_id || !socialAccount?.token || !waMessageId) return;
  const url = `https://graph.facebook.com/${getGraphVersion()}/${socialAccount.phone_id}/messages`;
  try {
    await axios.post(
      url,
      {
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: waMessageId,
      },
      {
        headers: {
          Authorization: `Bearer ${socialAccount.token}`,
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      }
    );
  } catch (err) {
    console.warn('WhatsApp markAsRead failed:', err.response?.data || err.message);
  }
}

/**
 * Sends a WhatsApp message. Uses native reply buttons when buttons are present,
 * and falls back to numbered plain text if Meta rejects the interactive payload.
 */
async function sendMessage(socialAccount, recipientPhone, payload = {}) {
  const { text = '', buttons = [], mediaUrl = null, messageType = 'text' } = payload;

  if (!socialAccount?.phone_id || !socialAccount?.token) {
    return { sent: false, waMessageId: null, status: 'failed', error: 'Missing WhatsApp credentials' };
  }

  const url = `https://graph.facebook.com/${getGraphVersion()}/${socialAccount.phone_id}/messages`;
  const headers = {
    Authorization: `Bearer ${socialAccount.token}`,
    'Content-Type': 'application/json',
  };

  // Interactive native buttons (max 3) with plain-text numbered fallback
  if (Array.isArray(buttons) && buttons.length > 0) {
    const interactiveBody = {
      messaging_product: 'whatsapp',
      to: recipientPhone,
      type: 'interactive',
      interactive: {
        type: 'button',
        body: { text: text || 'Please select an option:' },
        action: {
          buttons: buttons.slice(0, 3).map((b, idx) => ({
            type: 'reply',
            reply: {
              id: String(b.id || `btn_${idx + 1}`).slice(0, 256),
              title: String(b.title || `Option ${idx + 1}`).slice(0, 20),
            },
          })),
        },
      },
    };

    try {
      const resp = await axios.post(url, interactiveBody, { headers, timeout: 15000 });
      return {
        sent: true,
        waMessageId: resp.data?.messages?.[0]?.id || null,
        status: 'sent',
        messageType: 'interactive',
        renderedText: text,
      };
    } catch (interactiveErr) {
      console.warn(
        'WhatsApp native buttons rejected; falling back to numbered text:',
        interactiveErr.response?.data || interactiveErr.message
      );
      const fallbackText = appendNumberedButtons(text, buttons);
      return sendPlainText(url, headers, recipientPhone, fallbackText);
    }
  }

  // Media message
  if (mediaUrl && ['image', 'video', 'document', 'audio'].includes(messageType)) {
    const mediaPayload = { link: mediaUrl };
    if (text && ['image', 'video', 'document'].includes(messageType)) {
      mediaPayload.caption = text;
    }
    try {
      const resp = await axios.post(
        url,
        {
          messaging_product: 'whatsapp',
          to: recipientPhone,
          type: messageType,
          [messageType]: mediaPayload,
        },
        { headers, timeout: 15000 }
      );
      return {
        sent: true,
        waMessageId: resp.data?.messages?.[0]?.id || null,
        status: 'sent',
        messageType,
        renderedText: text,
      };
    } catch (err) {
      console.error('WhatsApp media send failed:', err.response?.data || err.message);
      return { sent: false, waMessageId: null, status: 'failed', error: err.message };
    }
  }

  return sendPlainText(url, headers, recipientPhone, text);
}

async function sendPlainText(url, headers, recipientPhone, bodyText) {
  try {
    const resp = await axios.post(
      url,
      {
        messaging_product: 'whatsapp',
        to: recipientPhone,
        type: 'text',
        text: { body: bodyText || '' },
      },
      { headers, timeout: 15000 }
    );
    return {
      sent: true,
      waMessageId: resp.data?.messages?.[0]?.id || null,
      status: 'sent',
      messageType: 'text',
      renderedText: bodyText,
    };
  } catch (err) {
    console.error('WhatsApp text send failed:', err.response?.data || err.message);
    return { sent: false, waMessageId: null, status: 'failed', error: err.message };
  }
}

module.exports = {
  parseInboundWebhook,
  markAsRead,
  sendMessage,
  appendNumberedButtons,
};
