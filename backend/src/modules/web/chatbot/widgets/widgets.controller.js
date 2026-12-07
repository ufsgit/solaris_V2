const Joi = require('joi');
const widgetsService = require('./widgets.service');
const { processIncomingMessage } = require('../chatbot-engine/message.orchestrator');

const widgetSchema = Joi.object({
  chatbotId: Joi.number().integer().positive().required(),
  widgetName: Joi.string().trim().min(1).max(150).required(),
  welcomeMessage: Joi.string().allow('', null).optional(),
  brandColor: Joi.string().trim().max(20).optional(),
  position: Joi.string().valid('bottom-right', 'bottom-left').optional(),
  allowedDomains: Joi.alternatives().try(Joi.array().items(Joi.string()), Joi.string()).optional(),
  isActive: Joi.boolean().optional(),
});

async function list(req, res, next) {
  try {
    const widgets = await widgetsService.listWidgets(req.user.companyId);
    return res.status(200).json({ success: true, data: widgets });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = widgetSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }
    const widget = await widgetsService.saveWidget(req.user.companyId, null, value);
    return res.status(201).json({
      success: true,
      message: 'Website widget created.',
      data: widget,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid widget ID is required.' });
    }
    const { error, value } = widgetSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }
    const widget = await widgetsService.saveWidget(req.user.companyId, id, value);
    return res.status(200).json({
      success: true,
      message: 'Website widget updated.',
      data: widget,
    });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid widget ID is required.' });
    }
    await widgetsService.deleteWidget(req.user.companyId, id);
    return res.status(200).json({ success: true, message: 'Website widget deleted.' });
  } catch (err) {
    return next(err);
  }
}

async function serveEmbedScript(req, res, next) {
  try {
    const token = String(req.params.token || '').trim();
    const widget = await widgetsService.resolveWidgetByToken(token);
    if (!widget) {
      return res.status(404).type('application/javascript').send('/* Widget not found or inactive */');
    }

    const allowed = widgetsService.isOriginAllowedForWidget(
      widget.allowedDomains,
      req.headers.origin,
      req.headers.referer
    );
    if (!allowed) {
      return res.status(403).type('application/javascript').send('/* Origin not allowed */');
    }

    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).send(widgetsService.buildEmbedScript(widget, token));
  } catch (err) {
    return next(err);
  }
}

async function handlePublicMessage(req, res, next) {
  try {
    const token = String(req.params.token || '').trim();
    const widget = await widgetsService.resolveWidgetByToken(token);
    if (!widget) {
      return res.status(404).json({ success: false, message: 'Widget not found or inactive.' });
    }

    const allowed = widgetsService.isOriginAllowedForWidget(
      widget.allowedDomains,
      req.headers.origin,
      req.headers.referer
    );
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Origin is not permitted for this widget.' });
    }

    const messageText = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!messageText) {
      return res.status(400).json({ success: false, message: 'message is required.' });
    }

    const clientIp =
      (req.headers['x-forwarded-for'] && String(req.headers['x-forwarded-for']).split(',')[0].trim()) ||
      req.ip ||
      'unknown';
    const visitorId =
      typeof req.body?.visitorId === 'string' && req.body.visitorId.trim()
        ? req.body.visitorId.trim()
        : clientIp;
    const visitorName =
      typeof req.body?.visitorName === 'string' && req.body.visitorName.trim()
        ? req.body.visitorName.trim()
        : `Widget_${clientIp}`;

    const result = await processIncomingMessage({
      companyId: widget.company_id,
      channel: 'website',
      widget,
      senderId: visitorId,
      senderName: visitorName,
      messageText,
      messageType: 'text',
    });

    return res.status(200).json({
      success: true,
      data: {
        conversationId: result.conversationId,
        handledBy: result.handledBy,
        reply: result.reply,
        buttons: result.buttons || [],
        action: result.action || null,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  create,
  update,
  remove,
  serveEmbedScript,
  handlePublicMessage,
};
