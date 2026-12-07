const DEFAULT_FALLBACK_TEXT =
  'Thank you for your message. Our team will assist you shortly.';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeContactPhone(raw, channel) {
  const trimmed = String(raw || '').trim();
  if (channel === 'whatsapp') {
    const digits = trimmed.replace(/[^\d]/g, '');
    return digits || trimmed;
  }
  return trimmed;
}

function buildDefaultContactName(channel, identifier) {
  const id = String(identifier || 'unknown').trim();
  switch (channel) {
    case 'instagram':
      return `IG_${id}`;
    case 'facebook':
      return `FB_${id}`;
    case 'website':
      return `Widget_${id}`;
    case 'whatsapp':
    default:
      return id;
  }
}

/**
 * Checks whether messageText matches a keyword list.
 * Supports "*" wildcard or case-insensitive whole-word match.
 */
function matchKeywords(messageText, triggerKeywords, { allowWildcard = true } = {}) {
  const text = String(messageText || '').trim();
  const list = Array.isArray(triggerKeywords) ? triggerKeywords : [];

  for (const rawKw of list) {
    const kw = String(rawKw || '').trim();
    if (!kw) continue;

    if (kw === '*') {
      if (allowWildcard) {
        return { matched: true, isWildcard: true, keyword: '*' };
      }
      continue;
    }

    if (!text) continue;

    const escaped = escapeRegex(kw);
    const regex = new RegExp(`(^|\\W)${escaped}($|\\W)`, 'i');
    if (regex.test(text) || text.toLowerCase() === kw.toLowerCase()) {
      return { matched: true, isWildcard: false, keyword: kw };
    }
  }

  return { matched: false, isWildcard: false, keyword: null };
}

function isFallbackWelcomeBot(bot, channel) {
  const nameLower = String(bot.name || '').toLowerCase();
  const keywords = Array.isArray(bot.trigger_keywords) ? bot.trigger_keywords : [];
  const hasEmptyOrWildcard =
    keywords.length === 0 || keywords.some((k) => String(k).trim() === '*');

  if (channel === 'instagram') {
    return Number(bot.is_welcome) === 1;
  }

  return (
    Number(bot.is_welcome) === 1 ||
    nameLower.includes('welcome') ||
    nameLower.includes('main menu') ||
    hasEmptyOrWildcard
  );
}

/**
 * Step 6: Picks the bot to run based on active session, trigger keywords, and channel fallback rules.
 */
function selectBot({ activeBots = [], activeSession = null, messageText = '', channel, forcedChatbotId = null }) {
  // Website widget skips keyword matching and runs its linked chatbot_id directly
  if (channel === 'website' && forcedChatbotId) {
    const widgetBot = activeBots.find((b) => Number(b.chatbot_id) === Number(forcedChatbotId)) || null;
    return {
      bot: widgetBot,
      resetSession: false,
      matchReason: widgetBot ? 'widget_linked' : 'none',
    };
  }

  const sessionBot = activeSession
    ? activeBots.find((b) => Number(b.chatbot_id) === Number(activeSession.chatbot_id)) || null
    : null;

  // Prefer explicit (non-wildcard) keyword matches first
  let specificKeywordBot = null;
  let wildcardKeywordBot = null;

  for (const bot of activeBots) {
    const specific = matchKeywords(messageText, bot.trigger_keywords, { allowWildcard: false });
    if (specific.matched && !specificKeywordBot) {
      specificKeywordBot = bot;
      break;
    }
    const wildcard = matchKeywords(messageText, bot.trigger_keywords, { allowWildcard: true });
    if (wildcard.matched && wildcard.isWildcard && !wildcardKeywordBot) {
      wildcardKeywordBot = bot;
    }
  }

  // Both session + explicit keyword -> delete session and restart at node 1
  if (sessionBot && specificKeywordBot) {
    return {
      bot: specificKeywordBot,
      resetSession: true,
      matchReason: 'session_and_keyword_reset',
    };
  }

  // Active session only -> continue current bot
  if (sessionBot) {
    return {
      bot: sessionBot,
      resetSession: false,
      matchReason: 'session',
    };
  }

  // Keyword match (specific first, else wildcard)
  if (specificKeywordBot) {
    return {
      bot: specificKeywordBot,
      resetSession: false,
      matchReason: 'keyword',
    };
  }
  if (wildcardKeywordBot) {
    return {
      bot: wildcardKeywordBot,
      resetSession: false,
      matchReason: 'wildcard',
    };
  }

  // Fallback bot by channel
  let fallbackBot = activeBots.find((b) => isFallbackWelcomeBot(b, channel)) || null;
  if (!fallbackBot && channel === 'instagram') {
    fallbackBot =
      activeBots.find((b) => String(b.name || '').toLowerCase().includes('welcome')) || null;
  }

  return {
    bot: fallbackBot,
    resetSession: false,
    matchReason: fallbackBot ? 'fallback' : 'none',
  };
}

/**
 * Interactive button matching in strict priority order:
 * 1) exact button.id
 * 2) auto id <nodeId>_btn_1/2/3
 * 3) number reply 1/2/3
 * 4) button title (case-insensitive)
 */
function matchInteractiveButton(node, incomingText) {
  const buttons = Array.isArray(node?.buttons) ? node.buttons.slice(0, 3) : [];
  const raw = String(incomingText || '').trim();
  const lower = raw.toLowerCase();

  if (!raw || buttons.length === 0) return null;

  // 1) Exact button id
  const byId = buttons.find((btn) => btn.id && String(btn.id).trim() === raw);
  if (byId) return byId;

  // 2) Auto id <nodeId>_btn_1/2/3
  for (let i = 0; i < buttons.length; i += 1) {
    const autoId = `${node.id}_btn_${i + 1}`;
    if (lower === autoId.toLowerCase()) {
      return buttons[i];
    }
  }

  // 3) Number reply 1/2/3
  if (/^[1-3]$/.test(raw)) {
    const idx = Number(raw) - 1;
    if (buttons[idx]) return buttons[idx];
  }

  // 4) Button title (case-insensitive)
  const byTitle = buttons.find(
    (btn) => String(btn.title || '').trim().toLowerCase() === lower
  );
  if (byTitle) return byTitle;

  return null;
}

function formatButtonsForOutput(node) {
  const buttons = Array.isArray(node?.buttons) ? node.buttons.slice(0, 3) : [];
  return buttons.map((btn, idx) => ({
    id: btn.id && String(btn.id).trim() ? String(btn.id).trim() : `${node.id}_btn_${idx + 1}`,
    title: String(btn.title || `Option ${idx + 1}`).trim(),
    next: btn.next || null,
  }));
}

/**
 * Step 7: Executes one turn of the rule-based flow engine.
 * Shared by live webhooks, Website Widget, and POST /api/chatbots/:id/test.
 */
function runFlowStep({
  flow,
  currentNodeId = null,
  sessionData = {},
  incomingText = '',
  isContinuingSession = false,
}) {
  const nodes = Array.isArray(flow?.nodes) ? flow.nodes : [];
  const cleanSessionData =
    sessionData && typeof sessionData === 'object' ? { ...sessionData } : {};

  if (nodes.length === 0) {
    return {
      reply: DEFAULT_FALLBACK_TEXT,
      buttons: [],
      nextNodeId: null,
      sessionData: cleanSessionData,
      action: 'fallback',
      deleteSession: false,
    };
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const startNode = currentNodeId ? nodeMap.get(currentNodeId) : nodes[0];

  if (!startNode) {
    return {
      reply: DEFAULT_FALLBACK_TEXT,
      buttons: [],
      nextNodeId: null,
      sessionData: cleanSessionData,
      action: 'fallback',
      deleteSession: false,
    };
  }

  function enterNode(targetNode, state, depth = 0) {
    if (!targetNode || depth > 6) {
      return {
        reply: DEFAULT_FALLBACK_TEXT,
        buttons: [],
        nextNodeId: null,
        sessionData: state,
        action: 'fallback',
        deleteSession: false,
      };
    }

    switch (targetNode.type) {
      case 'message': {
        const nextId = targetNode.next || null;
        return {
          reply: targetNode.content || DEFAULT_FALLBACK_TEXT,
          buttons: [],
          nextNodeId: nextId,
          sessionData: { ...state, _awaitingNodeId: null },
          action: 'reply',
          deleteSession: !nextId,
        };
      }

      case 'interactive': {
        return {
          reply: targetNode.content || 'Please choose an option:',
          buttons: formatButtonsForOutput(targetNode),
          nextNodeId: targetNode.id,
          sessionData: { ...state, _awaitingNodeId: targetNode.id },
          action: 'reply',
          deleteSession: false,
        };
      }

      case 'collect_input': {
        return {
          reply: targetNode.content || 'Please enter your response:',
          buttons: [],
          nextNodeId: targetNode.id,
          sessionData: { ...state, _awaitingNodeId: targetNode.id },
          action: 'reply',
          deleteSession: false,
        };
      }

      case 'condition': {
        const normalizedInput = String(incomingText || '').trim().toLowerCase();
        const rules = Array.isArray(targetNode.rules) ? targetNode.rules : [];
        const matchedRule = rules.find(
          (r) => String(r.match || '').trim().toLowerCase() === normalizedInput
        );
        const destId = matchedRule?.next || targetNode.default || null;
        const destNode = destId ? nodeMap.get(destId) : null;
        return enterNode(destNode, { ...state, _awaitingNodeId: null }, depth + 1);
      }

      case 'transfer': {
        return {
          reply: targetNode.content || 'Connecting you with our support team. Please hold on.',
          buttons: [],
          nextNodeId: null,
          sessionData: { ...state, _awaitingNodeId: null },
          action: 'transfer',
          deleteSession: true,
        };
      }

      case 'end': {
        return {
          reply: targetNode.content || 'Thank you for chatting with us!',
          buttons: [],
          nextNodeId: null,
          sessionData: { ...state, _awaitingNodeId: null },
          action: 'end',
          deleteSession: true,
        };
      }

      default:
        return {
          reply: targetNode.content || DEFAULT_FALLBACK_TEXT,
          buttons: [],
          nextNodeId: targetNode.next || null,
          sessionData: { ...state, _awaitingNodeId: null },
          action: 'reply',
          deleteSession: !targetNode.next,
        };
    }
  }

  // Handle interactive button reply if we are continuing on an interactive node
  if (
    startNode.type === 'interactive' &&
    (isContinuingSession || cleanSessionData._awaitingNodeId === startNode.id)
  ) {
    const matchedBtn = matchInteractiveButton(startNode, incomingText);
    if (matchedBtn) {
      const key = startNode.variable || startNode.id;
      const updatedState = {
        ...cleanSessionData,
        [key]: matchedBtn.title,
        _awaitingNodeId: null,
      };
      const destId = matchedBtn.next || startNode.next || null;
      const destNode = destId ? nodeMap.get(destId) : null;
      if (!destNode) {
        return {
          reply: DEFAULT_FALLBACK_TEXT,
          buttons: [],
          nextNodeId: null,
          sessionData: updatedState,
          action: 'end',
          deleteSession: true,
        };
      }
      return enterNode(destNode, updatedState, 1);
    }

    // Invalid reply -> re-prompt this interactive node and wait
    return {
      reply: startNode.content || 'Please choose an option:',
      buttons: formatButtonsForOutput(startNode),
      nextNodeId: startNode.id,
      sessionData: { ...cleanSessionData, _awaitingNodeId: startNode.id },
      action: 'reply',
      deleteSession: false,
    };
  }

  // Handle collect_input capture if we already prompted on this node
  if (
    startNode.type === 'collect_input' &&
    (isContinuingSession || cleanSessionData._awaitingNodeId === startNode.id)
  ) {
    const key = startNode.variable || startNode.id;
    const updatedState = {
      ...cleanSessionData,
      [key]: String(incomingText || '').trim(),
      _awaitingNodeId: null,
    };
    const destNode = startNode.next ? nodeMap.get(startNode.next) : null;
    if (!destNode) {
      return {
        reply: DEFAULT_FALLBACK_TEXT,
        buttons: [],
        nextNodeId: null,
        sessionData: updatedState,
        action: 'end',
        deleteSession: true,
      };
    }
    return enterNode(destNode, updatedState, 1);
  }

  // Standard node entry (first node or advancing after message)
  return enterNode(startNode, cleanSessionData, 0);
}

module.exports = {
  DEFAULT_FALLBACK_TEXT,
  normalizeContactPhone,
  buildDefaultContactName,
  matchKeywords,
  selectBot,
  matchInteractiveButton,
  runFlowStep,
};
