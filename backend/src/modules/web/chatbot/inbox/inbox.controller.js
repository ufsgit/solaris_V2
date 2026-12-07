const Joi = require('joi');
const inboxService = require('./inbox.service');
const { listCompanyAgents } = require('./agents.service');
const { inferMessageTypeFromMime } = require('../../../../config/upload');

const updateConversationSchema = Joi.object({
  status: Joi.string().valid('open', 'resolved', 'pending').optional(),
  assignedTo: Joi.number().integer().positive().allow(null).optional(),
  assigned_to: Joi.number().integer().positive().allow(null).optional(),
  markRead: Joi.boolean().optional(),
});

const updateContactSchema = Joi.object({
  name: Joi.string().trim().max(255).optional(),
  email: Joi.string().trim().email().allow('', null).optional(),
  tags: Joi.array().items(Joi.string().trim()).optional(),
  optedIn: Joi.boolean().optional(),
});

function getPublicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(
    /\/+$/,
    ''
  );
}

async function list(req, res, next) {
  try {
    const data = await inboxService.listConversations(req.user, {
      status: req.query.status,
      assigned: req.query.assigned,
      channel: req.query.channel,
      search: req.query.search,
      limit: req.query.limit,
      offset: req.query.offset,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function getMessages(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid conversation ID is required.' });
    }
    const data = await inboxService.getConversationMessages(req.user, id, {
      limit: req.query.limit,
      offset: req.query.offset,
    });
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid conversation ID is required.' });
    }

    let mediaUrl = req.body?.mediaUrl || null;
    let messageType = req.body?.messageType || 'text';

    if (req.file) {
      mediaUrl = `${getPublicBaseUrl()}/uploads/${req.file.filename}`;
      messageType = req.body?.messageType || inferMessageTypeFromMime(req.file.mimetype);
    }

    const result = await inboxService.sendAgentReply(req.user, id, {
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

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid conversation ID is required.' });
    }

    const { error, value } = updateConversationSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const normalized = {
      status: value.status,
      markRead: value.markRead,
    };
    if (Object.prototype.hasOwnProperty.call(value, 'assignedTo')) {
      normalized.assignedTo = value.assignedTo;
    } else if (Object.prototype.hasOwnProperty.call(value, 'assigned_to')) {
      normalized.assignedTo = value.assigned_to;
    }

    const conversation = await inboxService.updateConversation(req.user, id, normalized);
    return res.status(200).json({
      success: true,
      message: 'Conversation updated.',
      data: conversation,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateContact(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid conversation ID is required.' });
    }

    const { error, value } = updateContactSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const contact = await inboxService.updateConversationContact(req.user, id, value);
    return res.status(200).json({
      success: true,
      message: 'Contact updated.',
      data: contact,
    });
  } catch (err) {
    return next(err);
  }
}

async function convertToLead(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid conversation ID is required.' });
    }

    const data = await inboxService.convertContactToLead(req.user, id, {
      leadId: req.body?.leadId ?? null,
      enquiryForId: req.body?.enquiryForId ?? null,
    });

    return res.status(200).json({
      success: true,
      message: 'Contact linked to Solaris lead.',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function listAgents(req, res, next) {
  try {
    const roleFilter = typeof req.query.role === 'string' ? req.query.role : 'agent';
    const data = await listCompanyAgents(req.user.companyId, roleFilter);
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  listAgents,
  getMessages,
  sendMessage,
  update,
  updateContact,
  convertToLead,
};
