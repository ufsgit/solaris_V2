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
 * Sends a Facebook Messenger reply via Graph API with buttons appended as a numbered list.
 */
async function sendMessage(socialAccount, recipientPsid, payload = {}) {
  const { text = '', buttons = [], mediaUrl = null, messageType = 'text' } = payload;

  if (!socialAccount?.token) {
    return { sent: false, waMessageId: null, status: 'failed', error: 'Missing Facebook token' };
  }

  const url = `https://graph.facebook.com/${getGraphVersion()}/me/messages`;
  const renderedText = appendNumberedButtons(text, buttons);

  const messageBody =
    mediaUrl && ['image', 'video', 'audio', 'document'].includes(messageType)
      ? {
          attachment: {
            type: messageType === 'document' ? 'file' : messageType,
            payload: { url: mediaUrl, is_reusable: true },
          },
        }
      : { text: renderedText };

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
      messageType: mediaUrl ? messageType : 'text',
      renderedText,
    };
  } catch (err) {
    console.error('Facebook sendMessage failed:', err.response?.data || err.message);
    return { sent: false, waMessageId: null, status: 'failed', error: err.message, renderedText };
  }
}

module.exports = {
  parseInboundWebhook,
  sendMessage,
};
