const Joi = require('joi');
const { CHANNELS } = require('../../../../utils/flow-validator.util');
const chatbotsService = require('./chatbots.service');

const createChatbotSchema = Joi.object({
  name: Joi.string().trim().min(1).max(150).required(),
  channel: Joi.string().valid(...CHANNELS).required(),
  triggerKeywords: Joi.alternatives().try(Joi.array().items(Joi.string()), Joi.string()).optional(),
  trigger_keywords: Joi.alternatives().try(Joi.array().items(Joi.string()), Joi.string()).optional(),
  flow: Joi.object().unknown(true).optional(),
  isActive: Joi.boolean().optional(),
  isWelcome: Joi.boolean().optional(),
});

const updateChatbotSchema = Joi.object({
  name: Joi.string().trim().min(1).max(150).optional(),
  channel: Joi.string().valid(...CHANNELS).optional(),
  triggerKeywords: Joi.alternatives().try(Joi.array().items(Joi.string()), Joi.string()).optional(),
  trigger_keywords: Joi.alternatives().try(Joi.array().items(Joi.string()), Joi.string()).optional(),
  flow: Joi.object().unknown(true).optional(),
  isActive: Joi.boolean().optional(),
  isWelcome: Joi.boolean().optional(),
});

async function list(req, res, next) {
  try {
    const bots = await chatbotsService.listChatbots(req.user.companyId, {
      channel: req.query.channel,
      isActive: req.query.isActive,
    });
    return res.status(200).json({ success: true, data: bots });
  } catch (err) {
    return next(err);
  }
}

async function getOne(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid chatbot ID is required.' });
    }
    const bot = await chatbotsService.getChatbotById(req.user.companyId, id);
    if (!bot) {
      return res.status(404).json({ success: false, message: 'Chatbot not found.' });
    }
    return res.status(200).json({ success: true, data: bot });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = createChatbotSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { chatbot, warnings } = await chatbotsService.createChatbot(
      req.user.companyId,
      req.user.userId,
      value
    );
    return res.status(201).json({
      success: true,
      message: 'Chatbot created successfully.',
      data: chatbot,
      warnings,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid chatbot ID is required.' });
    }

    const { error, value } = updateChatbotSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }

    const { chatbot, warnings } = await chatbotsService.updateChatbot(req.user.companyId, id, value);
    return res.status(200).json({
      success: true,
      message: 'Chatbot updated successfully.',
      data: chatbot,
      warnings,
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id || typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'Valid chatbot ID and boolean isActive flag are required.',
      });
    }
    const chatbot = await chatbotsService.toggleChatbotStatus(
      req.user.companyId,
      id,
      req.body.isActive
    );
    return res.status(200).json({
      success: true,
      message: 'Chatbot status updated.',
      data: chatbot,
    });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid chatbot ID is required.' });
    }
    await chatbotsService.deleteChatbot(req.user.companyId, id);
    return res.status(200).json({ success: true, message: 'Chatbot deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}

async function test(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid chatbot ID is required.' });
    }
    const result = await chatbotsService.testChatbot(req.user.companyId, id, {
      message: req.body?.message ?? '',
      currentNodeId: req.body?.currentNodeId ?? null,
      sessionData: req.body?.sessionData ?? {},
    });
    return res.status(200).json({ success: true, data: result });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  getOne,
  create,
  update,
  toggleStatus,
  remove,
  test,
};
