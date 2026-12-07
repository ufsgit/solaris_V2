const axios = require('axios');
const facebookAdapter = require('./facebook.adapter');

function getGraphVersion() {
  return process.env.META_GRAPH_API_VERSION || 'v21.0';
}

/**
 * Parses Instagram Messaging webhook payload (same base structure as Facebook).
 */
function parseInboundWebhook(payload) {
  const parsed = facebookAdapter.parseInboundWebhook(payload);
  return {
    messages: parsed.messages.map((m) => ({
      ...m,
      channel: 'instagram',
    })),
  };
}

/**
 * Fetches missing message text from Instagram Graph API when webhook omits it.
 */
async function fetchMissingText(socialAccount, waMessageId) {
  if (!socialAccount?.token || !waMessageId) return '';
  const url = `https://graph.facebook.com/${getGraphVersion()}/${encodeURIComponent(waMessageId)}`;
  try {
    const resp = await axios.get(url, {
      params: {
        fields: 'message,attachments',
        access_token: socialAccount.token,
      },
      timeout: 10000,
    });
    return resp.data?.message || '';
  } catch (err) {
    console.warn('Instagram fetchMissingText failed:', err.response?.data || err.message);
    return '';
  }
}

/**
 * Sends Instagram reply via Graph API (buttons appended as numbered list, same as Facebook).
 */
async function sendMessage(socialAccount, recipientIgsid, payload = {}) {
  return facebookAdapter.sendMessage(socialAccount, recipientIgsid, payload);
}

module.exports = {
  parseInboundWebhook,
  fetchMissingText,
  sendMessage,
};
