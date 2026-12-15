const Joi = require('joi');
const socialAccountsService = require('./social-accounts.service');

const PLATFORMS = ['whatsapp', 'facebook', 'instagram'];

const createAccountSchema = Joi.object({
  campaignId: Joi.number().integer().positive().required().messages({
    'any.required': 'Campaign is required.',
    'number.base': 'Campaign is required.',
    'number.integer': 'Valid campaign is required.',
    'number.positive': 'Valid campaign is required.',
  }),
  platform: Joi.string().valid(...PLATFORMS).required(),
  accountName: Joi.string().trim().min(1).max(150).required(),
  phoneNumber: Joi.string().trim().max(30).allow('', null),
  phoneId: Joi.string().trim().max(100).allow('', null),
  accountId: Joi.string().trim().max(100).allow('', null),
  token: Joi.string().trim().min(1).required(),
  verifyToken: Joi.string().trim().max(255).allow('', null),
  wabaId: Joi.string().trim().max(100).allow('', null),
  appId: Joi.string().trim().max(100).allow('', null),
  isActive: Joi.boolean().optional(),
});

const updateAccountSchema = createAccountSchema.keys({
  token: Joi.string().trim().allow('', null).optional(),
});

async function list(req, res, next) {
  try {
    const platform = typeof req.query.platform === 'string' ? req.query.platform : null;
    const accounts = await socialAccountsService.listSocialAccounts(req.user.companyId, platform);
    return res.status(200).json({ success: true, data: accounts });
  } catch (err) {
    return next(err);
  }
}

async function create(req, res, next) {
  try {
    const { error, value } = createAccountSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }
    const account = await socialAccountsService.saveSocialAccount(req.user.companyId, null, value);
    return res.status(201).json({
      success: true,
      message: 'Social account connected.',
      data: account,
    });
  } catch (err) {
    return next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid social account ID is required.' });
    }
    const { error, value } = updateAccountSchema.validate(req.body || {});
    if (error) {
      return res.status(400).json({ success: false, message: error.details[0].message });
    }
    const account = await socialAccountsService.saveSocialAccount(req.user.companyId, id, value);
    return res.status(200).json({
      success: true,
      message: 'Social account updated.',
      data: account,
    });
  } catch (err) {
    return next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ success: false, message: 'Valid social account ID is required.' });
    }
    await socialAccountsService.deleteSocialAccount(req.user.companyId, id);
    return res.status(200).json({ success: true, message: 'Social account deleted.' });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  list,
  create,
  update,
  remove,
};
