const whatsappAdapter = require('./whatsapp.adapter');
const facebookAdapter = require('./facebook.adapter');
const instagramAdapter = require('./instagram.adapter');

/**
 * Dispatches an outbound message to the appropriate channel API.
 * For Website Widget, outbound delivery happens over HTTP JSON + Socket.IO directly.
 */
async function sendChannelMessage({
  channel,
  socialAccount,
  recipient,
  text,
  buttons = [],
  mediaUrl = null,
  messageType = 'text',
}) {
  switch (channel) {
    case 'whatsapp':
      return whatsappAdapter.sendMessage(socialAccount, recipient, {
        text,
        buttons,
        mediaUrl,
        messageType,
      });
    case 'facebook':
      return facebookAdapter.sendMessage(socialAccount, recipient, {
        text,
        buttons,
        mediaUrl,
        messageType,
      });
    case 'instagram':
      return instagramAdapter.sendMessage(socialAccount, recipient, {
        text,
        buttons,
        mediaUrl,
        messageType,
      });
    case 'website':
      return {
        sent: true,
        waMessageId: null,
        status: 'sent',
        messageType: buttons.length > 0 ? 'interactive' : messageType,
        renderedText: text,
      };
    default:
      return {
        sent: false,
        waMessageId: null,
        status: 'failed',
        error: `Unsupported channel: ${channel}`,
      };
  }
}

module.exports = {
  sendChannelMessage,
};
