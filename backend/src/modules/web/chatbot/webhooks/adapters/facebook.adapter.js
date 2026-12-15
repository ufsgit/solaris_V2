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
 * Parses Facebook Messenger webhook payload into normalized inbound messages.
 */
function parseInboundWebhook(payload) {
  const messages = [];
  const entries = Array.isArray(payload?.entry) ? payload.entry : [];

  for (const entry of entries) {
    const pageId = entry?.id || null;
    const messagingEvents = Array.isArray(entry?.messaging) ? entry.messaging : [];

    for (const event of messagingEvents) {
      if (event?.message?.is_echo) continue;

      const senderId = event?.sender?.id;
      if (!senderId) continue;

      let text = '';
      let mediaUrl = null;
      let messageType = 'text';
      let waMessageId = null;
      let metadata = null;

      if (event.message) {
        waMessageId = event.message.mid || null;
        text = event.message.text || '';

        if (event.message.quick_reply?.payload) {
          text = event.message.quick_reply.payload || text;
        }

        const firstAtt = Array.isArray(event.message.attachments)
          ? event.message.attachments[0]
          : null;
        if (firstAtt) {
          const attType = firstAtt.type;
          if (['image', 'video', 'audio'].includes(attType)) {
            messageType = attType;
            mediaUrl = firstAtt.payload?.url || null;
          } else if (attType === 'file') {
            messageType = 'document';
            mediaUrl = firstAtt.payload?.url || null;
          } else if (attType === 'location') {
            messageType = 'location';
            metadata = { location: firstAtt.payload?.coordinates || firstAtt.payload };
          }
        }
      } else if (event.postback) {
        waMessageId = event.postback.mid || null;
        text = event.postback.payload || event.postback.title || '';
      } else {
        continue;
      }

      messages.push({
        channel: 'facebook',
        lookupId: pageId,
        senderId,
        senderName: null,
        messageText: text,
        mediaUrl,
        messageType,
        waMessageId,
        metadata,
      });
    }
  }

  return { messages };
}

/**
 * Fetches a Facebook Messenger user's display name via Graph API.
 */
async function fetchSenderName(socialAccount, senderPsid) {
  if (!socialAccount?.token || !senderPsid) return null;
  try {
    const url = `https://graph.facebook.com/${getGraphVersion()}/${encodeURIComponent(senderPsid)}`;
    const resp = await axios.get(url, {
      params: { fields: 'name', access_token: socialAccount.token },
      timeout: 4000,
    });
    const name = typeof resp.data?.name === 'string' ? resp.data.name.trim() : '';
    return name || null;
  } catch {
    return null;
  }
}

/**
 * Builds Facebook Messenger Button Template payload (up to 3 clickable postback buttons).
 */
function buildButtonTemplateMessage(text, buttons = []) {
  const safeText = (text && String(text).trim()) || 'Please choose an option:';
  const templateButtons = buttons.slice(0, 3).map((b, idx) => {
    const rawTitle = String(b?.title || `Option ${idx + 1}`).trim();
    const title = rawTitle.length > 20 ? `${rawTitle.slice(0, 17)}...` : rawTitle;
    const payload = String(b?.id || rawTitle).trim().slice(0, 1000);
    return {
      type: 'postback',
      title,
      payload,
    };
  });

  return {
    attachment: {
      type: 'template',
      payload: {
        template_type: 'button',
        text: safeText.slice(0, 640),
        buttons: templateButtons,
      },
    },
  };
}

/**
 * Sends a Facebook Messenger reply via Graph API (with clickable Button Template for interactive steps).
 */
async function sendMessage(socialAccount, recipientPsid, payload = {}) {
  const { text = '', buttons = [], mediaUrl = null, messageType = 'text' } = payload;

  if (!socialAccount?.token) {
    return { sent: false, waMessageId: null, status: 'failed', error: 'Missing Facebook token' };
  }

  const url = `https://graph.facebook.com/${getGraphVersion()}/me/messages`;
  const hasButtons = Array.isArray(buttons) && buttons.length > 0;
  const renderedText = hasButtons ? appendNumberedButtons(text, buttons) : text || '';

  let messageBody;
  if (mediaUrl && ['image', 'video', 'audio', 'document'].includes(messageType)) {
    messageBody = {
      attachment: {
        type: messageType === 'document' ? 'file' : messageType,
        payload: { url: mediaUrl, is_reusable: true },
      },
    };
  } else if (hasButtons) {
    messageBody = buildButtonTemplateMessage(text, buttons);
  } else {
    messageBody = { text: renderedText };
  }

  try {
    const resp = await axios.post(
      url,
      {
        recipient: { id: recipientPsid },
        messaging_type: 'RESPONSE',
        message: messageBody,
      },
      {
        params: { access_token: socialAccount.token },
        timeout: 15000,
      }
    );

    return {
      sent: true,
      waMessageId: resp.data?.message_id || null,
      status: 'sent',
      messageType: mediaUrl ? messageType : hasButtons ? 'interactive' : 'text',
      renderedText: hasButtons ? text || 'Please choose an option:' : renderedText,
    };
  } catch (err) {
    console.error('Facebook sendMessage failed:', err.response?.data || err.message);
    return { sent: false, waMessageId: null, status: 'failed', error: err.message, renderedText };
  }
}

module.exports = {
  parseInboundWebhook,
  sendMessage,
  fetchSenderName,
};
