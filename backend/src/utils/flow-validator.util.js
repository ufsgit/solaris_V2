const Joi = require('joi');

const NODE_TYPES = ['message', 'interactive', 'collect_input', 'condition', 'transfer', 'end'];
const CHANNELS = ['whatsapp', 'facebook', 'instagram', 'website'];

const buttonSchema = Joi.object({
  id: Joi.string().trim().max(100).allow('', null),
  title: Joi.string().trim().min(1).max(100).required(),
  next: Joi.string().trim().max(100).allow('', null),
});

const conditionRuleSchema = Joi.object({
  match: Joi.string().trim().min(1).max(255).required(),
  next: Joi.string().trim().max(100).allow('', null),
});

const nodeSchema = Joi.object({
  id: Joi.string().trim().min(1).max(100).required(),
  type: Joi.string().valid(...NODE_TYPES).required(),
  content: Joi.string().allow('', null).default(''),
  next: Joi.string().trim().max(100).allow('', null),
  buttons: Joi.array().items(buttonSchema).max(3).optional(),
  rules: Joi.array().items(conditionRuleSchema).optional(),
  default: Joi.string().trim().max(100).allow('', null),
  variable: Joi.string().trim().max(100).allow('', null),
  position: Joi.object({
    x: Joi.number(),
    y: Joi.number(),
  }).optional(),
}).unknown(true);

const flowSchema = Joi.object({
  nodes: Joi.array().items(nodeSchema).default([]),
  edges: Joi.array().items(Joi.object().unknown(true)).default([]),
}).unknown(true);

/**
 * Normalizes trigger keywords from either comma-separated string or string[].
 */
function normalizeTriggerKeywords(input) {
  if (Array.isArray(input)) {
    return input
      .map((k) => String(k).trim())
      .filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
  }
  return ['*'];
}

/**
 * Validates chatbot flow JSON structure and referential safety checks:
 * - Unique node IDs
 * - Max 3 buttons on interactive nodes
 * - Every next / button.next / rule.next / default points to an existing node ID
 * - Collects non-blocking warnings (e.g., WhatsApp button titles > 20 chars)
 */
function validateFlowGraph(flowInput, channel = 'whatsapp') {
  const { error, value } = flowSchema.validate(flowInput || { nodes: [], edges: [] }, {
    abortEarly: false,
  });

  if (error) {
    return {
      valid: false,
      errors: error.details.map((d) => d.message),
      warnings: [],
      flow: null,
    };
  }

  const errors = [];
  const warnings = [];
  const nodeIds = new Set();

  for (const node of value.nodes) {
    if (nodeIds.has(node.id)) {
      errors.push(`Duplicate node id "${node.id}".`);
    }
    nodeIds.add(node.id);
  }

  for (const node of value.nodes) {
    if (node.next && !nodeIds.has(node.next)) {
      errors.push(`Node "${node.id}" next target "${node.next}" does not exist.`);
    }

    if (node.type === 'interactive') {
      const buttons = Array.isArray(node.buttons) ? node.buttons : [];
      if (buttons.length > 3) {
        errors.push(`Interactive node "${node.id}" exceeds the maximum of 3 buttons.`);
      }
      buttons.forEach((btn, index) => {
        if (btn.next && !nodeIds.has(btn.next)) {
          errors.push(
            `Node "${node.id}" button #${index + 1} ("${btn.title}") next target "${btn.next}" does not exist.`
          );
        }
        if (channel === 'whatsapp' && btn.title && btn.title.length > 20) {
          warnings.push(
            `Node "${node.id}" button "${btn.title}" exceeds WhatsApp's 20-character button limit.`
          );
        }
      });
    }

    if (node.type === 'condition') {
      const rules = Array.isArray(node.rules) ? node.rules : [];
      rules.forEach((rule, index) => {
        if (rule.next && !nodeIds.has(rule.next)) {
          errors.push(
            `Condition node "${node.id}" rule #${index + 1} next target "${rule.next}" does not exist.`
          );
        }
      });
      if (node.default && !nodeIds.has(node.default)) {
        errors.push(`Condition node "${node.id}" default target "${node.default}" does not exist.`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    flow: value,
  };
}

/**
 * Returns IDs of other nodes that link to targetNodeId (for delete-reference safety checks).
 */
function findIncomingReferences(flow, targetNodeId) {
  const refs = [];
  const nodes = Array.isArray(flow?.nodes) ? flow.nodes : [];

  for (const node of nodes) {
    if (node.id === targetNodeId) continue;

    const linksToTarget =
      node.next === targetNodeId ||
      node.default === targetNodeId ||
      (Array.isArray(node.buttons) && node.buttons.some((b) => b.next === targetNodeId)) ||
      (Array.isArray(node.rules) && node.rules.some((r) => r.next === targetNodeId));

    if (linksToTarget) {
      refs.push(node.id);
    }
  }

  return refs;
}

module.exports = {
  NODE_TYPES,
  CHANNELS,
  normalizeTriggerKeywords,
  validateFlowGraph,
  findIncomingReferences,
};
