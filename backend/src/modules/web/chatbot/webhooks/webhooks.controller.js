const { pool } = require('../../../../../db');
const { verifyMetaSignature } = require('../../../../utils/crypto.util');
const {
  resolveWebhookAccount,
  verifyWebhookChallengeToken,
} = require('../social-accounts/social-accounts.service');
const { processIncomingMessage } = require('../chatbot-engine/message.orchestrator');
const whatsappAdapter = require('./adapters/whatsapp.adapter');
const facebookAdapter = require('./adapters/facebook.adapter');
const instagramAdapter = require('./adapters/instagram.adapter');

function getAdapter(platform) {
  switch (platform) {
    case 'whatsapp':
      return whatsappAdapter;
    case 'facebook':
      return facebookAdapter;
    case 'instagram':
      return instagramAdapter;
    default:
      return null;
  }
}

/**
 * GET /api/webhooks/:platform — Meta webhook challenge verification.
 */
function createVerifyHandler(platform) {
  return async (req, res, next) => {
    try {
      const mode = req.query['hub.mode'];
      const verifyToken = req.query['hub.verify_token'];
      const challenge = req.query['hub.challenge'];

      if (mode !== 'subscribe' || !verifyToken || !challenge) {
        return res.status(400).send('Invalid verification parameters');
      }

      const valid = await verifyWebhookChallengeToken(platform, String(verifyToken));
      if (!valid) {
        return res.status(403).send('Verification token mismatch');
      }

      return res.status(200).type('text/plain').send(String(challenge));
    } catch (err) {
      return next(err);
    }
  };
}

async function processWebhookForPlatform(platform, body) {
  const adapter = getAdapter(platform);
  if (!adapter) return;

  try {
    const parsed = adapter.parseInboundWebhook(body || {});

    // Handle WhatsApp delivery/read status updates
    if (Array.isArray(parsed.statuses)) {
      for (const st of parsed.statuses) {
        const allowedStatuses = new Set(['sent', 'delivered', 'read', 'failed']);
        if (st.waMessageId && allowedStatuses.has(st.status)) {
          await pool.query(
            'UPDATE messages SET status = ? WHERE wa_message_id = ?',
            [st.status, st.waMessageId]
          );
        }
      }
    }

    // Handle inbound customer messages
    if (Array.isArray(parsed.messages)) {
      for (const msg of parsed.messages) {
        const socialAccount = await resolveWebhookAccount(platform, msg.lookupId);
        if (!socialAccount) {
          console.warn(
            `No active ${platform} social_account matched lookupId=${msg.lookupId}`
          );
          continue;
        }

        await processIncomingMessage({
          companyId: socialAccount.company_id || 1,
          channel: platform,
          socialAccount,
          senderId: msg.senderId,
          senderName: msg.senderName,
          messageText: msg.messageText,
          mediaUrl: msg.mediaUrl,
          messageType: msg.messageType,
          waMessageId: msg.waMessageId,
          metadata: msg.metadata,
        });
      }
    }
  } catch (err) {
    console.error(`Error processing ${platform} webhook:`, err);
  }
}

function mapMetaObjectToPlatform(objectType) {
  switch (String(objectType || '').toLowerCase()) {
    case 'whatsapp_business_account':
      return 'whatsapp';
    case 'page':
      return 'facebook';
    case 'instagram':
      return 'instagram';
    default:
      return null;
  }
}

/**
 * POST /api/webhooks/:platform — Meta inbound messages & delivery statuses.
 */
function createReceiveHandler(platform) {
  return async (req, res) => {
    const sigHeader = req.headers['x-hub-signature-256'];
    if (!verifyMetaSignature(req.rawBody, sigHeader)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid webhook signature.',
      });
    }

    // Acknowledge immediately so Meta does not retry due to timeout
    res.status(200).send('EVENT_RECEIVED');
    await processWebhookForPlatform(platform, req.body || {});
  };
}

/**
 * POST /api/webhooks/meta — Unified Meta webhook endpoint dispatching by body.object.
 */
async function receiveMeta(req, res) {
  const sigHeader = req.headers['x-hub-signature-256'];
  if (!verifyMetaSignature(req.rawBody, sigHeader)) {
    return res.status(403).json({
      success: false,
      message: 'Invalid webhook signature.',
    });
  }

  res.status(200).send('EVENT_RECEIVED');
  const platform = mapMetaObjectToPlatform(req.body?.object);
  if (!platform) {
    console.warn(`Unhandled Meta webhook object=${req.body?.object}`);
    return;
  }
  await processWebhookForPlatform(platform, req.body || {});
}

module.exports = {
  verifyMeta: createVerifyHandler('meta'),
  receiveMeta,
  verifyWhatsApp: createVerifyHandler('whatsapp'),
  receiveWhatsApp: createReceiveHandler('whatsapp'),
  verifyFacebook: createVerifyHandler('facebook'),
  receiveFacebook: createReceiveHandler('facebook'),
  verifyInstagram: createVerifyHandler('instagram'),
  receiveInstagram: createReceiveHandler('instagram'),
};
