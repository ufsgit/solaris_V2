const integrationService = require('./integration.service');

async function getState(req, res, next) {
  try {
    const data = await integrationService.getIntegrationsState();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function saveFacebook(req, res, next) {
  try {
    const data = await integrationService.saveFacebookConfig(req.user, req.body || {});
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function toggleChannel(req, res, next) {
  try {
    const { channel } = req.params;
    const data = await integrationService.toggleChannelActive(req.user, channel);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function testChannel(req, res, next) {
  try {
    const { channel } = req.params;
    const result = await integrationService.testChannelConnection(req.user, channel);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

async function disconnectChannel(req, res, next) {
  try {
    const { channel } = req.params;
    const data = await integrationService.disconnectChannel(req.user, channel);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

async function verifyLeadgenWebhook(req, res, next) {
  try {
    const mode = req.query['hub.mode'];
    const verifyToken = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode !== 'subscribe' || !verifyToken || !challenge) {
      return res.status(400).send('Invalid verification parameters');
    }

    const valid = await integrationService.verifyLeadgenToken(String(verifyToken));
    if (!valid) {
      return res.status(403).send('Verification token mismatch');
    }

    return res.status(200).type('text/plain').send(String(challenge));
  } catch (err) {
    return next(err);
  }
}

async function receiveLeadgenWebhook(req, res) {
  const sigHeader = req.headers['x-hub-signature-256'];
  const validSig = await integrationService.verifyLeadgenSignature(req.rawBody, sigHeader);
  if (!validSig) {
    return res.status(403).json({
      success: false,
      message: 'Invalid webhook signature.',
    });
  }

  res.status(200).send('EVENT_RECEIVED');
  await integrationService.processLeadgenWebhook(req.body || {});
}

module.exports = {
  getState,
  saveFacebook,
  toggleChannel,
  testChannel,
  disconnectChannel,
  verifyLeadgenWebhook,
  receiveLeadgenWebhook,
};
