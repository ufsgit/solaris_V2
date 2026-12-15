const Joi = require('joi');
const leadChatbotService = require('./lead-chatbot.service');
const { inferMessageTypeFromMime } = require('../../../config/upload');

const markReadSchema = Joi.object({
  conversationId: Joi.number().integer().positive().allow(null).optional(),
});

const convertSchema = Joi.object({
  conversationId: Joi.number().integer().positive().required(),
  leadId: Joi.number().integer().positive().allow(null).optional(),
  leadData: Joi.object({
    leadName: Joi.string().trim().max(255).optional(),
    email: Joi.string().trim().email().allow('', null).optional(),
    phone: Joi.string().trim().max(20).optional(),
    remarks: Joi.string().trim().allow('', null).optional(),
    assignedTo: Joi.number().integer().positive().allow(null).optional(),
    assignedToName: Joi.string().trim().max(255).allow('', null).optional(),
  }).optional(),
});

function getPublicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(
    /\/+$/,
    ''
  );
}

async function getUnreadMap(req, res, next) {
  try {
    const data = await leadChatbotService.getUnreadMap(req.user.companyId);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getLeadMessages(req, res, next) {
  try {
    const leadId = Number(req.params.leadId);
    if (!leadId) {
      return res.status(400).json({ success: false, message: 'Valid lead ID is required.' });
    }

    const data = await leadChatbotService.getLeadMessages(req.user, leadId, {
      conversationId: req.query.conversationId ? Number(req.query.conversationId) : null,
      limit: req.query.limit,
      offset: req.query.offset,
    });

    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function replyToLeadChat(req, res, next) {
  try {
    const leadId = Number(req.params.leadId);
    if (!leadId) {
      return res.status(400).json({ success: false, message: 'Valid lead ID is required.' });
    }

    let mediaUrl = req.body?.mediaUrl || null;
    let messageType = req.body?.messageType || 'text';

    if (req.file) {
      mediaUrl = `${getPublicBaseUrl()}/uploads/${req.file.filename}`;
      messageType = req.body?.messageType || inferMessageTypeFromMime(req.file.mimetype);
    }

    const result = await leadChatbotService.replyToLeadChat(req.user, leadId, {
      conversationId: req.body?.conversationId ? Number(req.body.conversationId) : null,
      content: req.body?.content ?? req.body?.message ?? '',
      mediaUrl,
      messageType,
      metadata: req.body?.metadata || null,
    });

    return res.status(201).json({
      success: true,
      message: result.deliveryWarning || 'Reply sent.',
      data: result.message,
      deliveryWarning: result.deliveryWarning,
    });
  } catch (err) {
    if (err.code === 'MESSAGING_WINDOW_EXPIRED') {
      return res.status(400).json({
        success: false,
        code: err.code,
        windowExpired: true,
        message: err.message,
      });
    }
    return next(err);
  }
}

async function markLeadChatRead(req, res, next) {
  try {
    const leadId = Number(req.params.leadId);
    if (!leadId) {
      return res.status(400).json({ success: false, message: 'Valid lead ID is required.' });
    }

    const { error, value } = markReadSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const data = await leadChatbotService.markLeadChatRead(
      req.user,
      leadId,
      value.conversationId || null
    );
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function convertChatToLead(req, res, next) {
  try {
    const { error, value } = convertSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const data = await leadChatbotService.convertChatToLead(req.user, value);
    return res.status(200).json({
      success: true,
      message: 'Conversation linked to lead.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function syncFacebook(req, res, next) {
  try {
    const data = await leadChatbotService.syncFacebookMessages(req.user.companyId);
    return res.status(200).json({
      success: true,
      message: data.synced > 0 ? `Synced ${data.synced} new message(s).` : 'Already up to date.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getUnreadMap,
  getLeadMessages,
  replyToLeadChat,
  markLeadChatRead,
  convertChatToLead,
  syncFacebook,
};
