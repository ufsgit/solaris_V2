const { pool } = require('../../../../../db');
const { parseJsonField } = require('../../../../utils/sp.util');
const { generateWidgetToken } = require('../../../../utils/crypto.util');

function normalizeAllowedDomains(input) {
  if (Array.isArray(input)) {
    return input.map((d) => String(d).trim().toLowerCase()).filter(Boolean);
  }
  if (typeof input === 'string') {
    return input
      .split(/[\n,]/)
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean);
  }
  return [];
}

function getPublicBaseUrl() {
  return (process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 5000}`).replace(
    /\/+$/,
    ''
  );
}

function mapWidgetRow(row) {
  const embedUrl = `${getPublicBaseUrl()}/api/widget/${row.widget_token}/embed.js`;
  return {
    widgetId: row.widget_id,
    companyId: row.company_id,
    chatbotId: row.chatbot_id,
    chatbotName: row.chatbot_name,
    widgetName: row.widget_name,
    welcomeMessage: row.welcome_message,
    brandColor: row.brand_color,
    position: row.position,
    allowedDomains: parseJsonField(row.allowed_domains, []),
    widgetToken: row.widget_token,
    embedUrl,
    embedScript: `<script src="${embedUrl}" async></script>`,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listWidgets(companyId) {
  const [rows] = await pool.query(
    `SELECT
       w.widget_id, w.company_id, w.chatbot_id, b.name AS chatbot_name,
       w.widget_name, w.welcome_message, w.brand_color, w.position,
       w.allowed_domains, w.widget_token, w.is_active, w.created_at, w.updated_at
     FROM website_widgets w
     INNER JOIN chatbots b ON b.chatbot_id = w.chatbot_id
     WHERE w.company_id = ?
       AND w.is_deleted = 0
     ORDER BY w.created_at DESC`,
    [companyId]
  );
  return rows.map(mapWidgetRow);
}

async function saveWidget(companyId, widgetId, payload) {
  const chatbotId = Number(payload.chatbotId);
  const [[botCheck]] = await pool.query(
    `SELECT COUNT(*) AS cnt
     FROM chatbots
     WHERE chatbot_id = ?
       AND company_id = ?
       AND channel = 'website'
       AND is_deleted = 0`,
    [chatbotId, companyId]
  );

  if (Number(botCheck?.cnt || 0) === 0) {
    const err = new Error('Invalid website chatbot for this company.');
    err.statusCode = 400;
    throw err;
  }

  const allowedDomains = normalizeAllowedDomains(payload.allowedDomains);
  const widgetName = String(payload.widgetName || '').trim();
  const welcomeMessage = payload.welcomeMessage || 'Hi! How can we help you today?';
  const brandColor = payload.brandColor || '#2563eb';
  const position = payload.position || 'bottom-right';
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;

  let savedId = widgetId ? Number(widgetId) : null;

  if (!savedId) {
    const token = generateWidgetToken();
    const [result] = await pool.query(
      `INSERT INTO website_widgets (
         company_id, chatbot_id, widget_name, welcome_message,
         brand_color, position, allowed_domains, widget_token, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId,
        chatbotId,
        widgetName,
        welcomeMessage,
        brandColor,
        position,
        JSON.stringify(allowedDomains),
        token,
        isActive,
      ]
    );
    savedId = result.insertId;
  } else {
    const [result] = await pool.query(
      `UPDATE website_widgets
       SET
         chatbot_id = ?,
         widget_name = ?,
         welcome_message = ?,
         brand_color = ?,
         position = ?,
         allowed_domains = ?,
         is_active = ?
       WHERE widget_id = ?
         AND company_id = ?
         AND is_deleted = 0`,
      [
        chatbotId,
        widgetName,
        welcomeMessage,
        brandColor,
        position,
        JSON.stringify(allowedDomains),
        isActive,
        savedId,
        companyId,
      ]
    );

    if (result.affectedRows === 0) {
      const err = new Error('Website widget not found.');
      err.statusCode = 404;
      throw err;
    }
  }

  const widgets = await listWidgets(companyId);
  return widgets.find((w) => w.widgetId === Number(savedId)) || { widgetId: savedId };
}

async function deleteWidget(companyId, widgetId) {
  const [result] = await pool.query(
    `UPDATE website_widgets
     SET is_deleted = 1, is_active = 0
     WHERE widget_id = ? AND company_id = ?`,
    [widgetId, companyId]
  );
  if (result.affectedRows === 0) {
    const err = new Error('Website widget not found.');
    err.statusCode = 404;
    throw err;
  }
  return { status: 'SUCCESS', affected_rows: result.affectedRows, message: 'Widget deleted.' };
}

async function resolveWidgetByToken(widgetToken) {
  const [rows] = await pool.query(
    `SELECT
       w.widget_id, w.company_id, w.chatbot_id, w.widget_name,
       w.welcome_message, w.brand_color, w.position, w.allowed_domains,
       b.name AS chatbot_name, b.flow AS chatbot_flow, b.is_active AS chatbot_is_active
     FROM website_widgets w
     INNER JOIN chatbots b ON b.chatbot_id = w.chatbot_id
     WHERE w.widget_token = ?
       AND w.is_active = 1
       AND w.is_deleted = 0
       AND b.is_deleted = 0
     LIMIT 1`,
    [widgetToken]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...row,
    allowedDomains: parseJsonField(row.allowed_domains, []),
  };
}

/**
 * Checks if request Origin / Referer matches allowed_domains (empty or "*" allows all domains).
 */
function isOriginAllowedForWidget(allowedDomains, originHeader, refererHeader) {
  if (!Array.isArray(allowedDomains) || allowedDomains.length === 0) return true;
  if (allowedDomains.includes('*')) return true;

  const source = originHeader || refererHeader || '';
  if (!source) return true;

  try {
    const hostname = new URL(source).hostname.toLowerCase();
    return allowedDomains.some((entry) => {
      const normalized = entry.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
      if (normalized.startsWith('*.')) {
        const suffix = normalized.slice(1);
        return hostname.endsWith(suffix) || hostname === normalized.slice(2);
      }
      return hostname === normalized;
    });
  } catch {
    return false;
  }
}

/**
 * Generates a self-contained floating chat widget embed script.
 */
function buildEmbedScript(widget, widgetToken) {
  const config = {
    name: widget.widget_name || 'Support Chat',
    welcomeMessage: widget.welcome_message || 'Hi! How can we help you today?',
    brandColor: widget.brand_color || '#2563eb',
    position: widget.position === 'bottom-left' ? 'left' : 'right',
    endpoint: `${getPublicBaseUrl()}/api/widget/${encodeURIComponent(widgetToken)}/message`,
  };

  return `(function () {
  if (window.__SOLARIS_WIDGET_LOADED__) return;
  window.__SOLARIS_WIDGET_LOADED__ = true;
  var cfg = ${JSON.stringify(config)};
  var visitorKey = 'solaris_widget_visitor_' + ${JSON.stringify(widgetToken)};
  var visitorId = localStorage.getItem(visitorKey);
  if (!visitorId) {
    visitorId = 'v_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(visitorKey, visitorId);
  }
  var root = document.createElement('div');
  root.id = 'solaris-chat-widget';
  root.style.cssText = 'position:fixed;bottom:20px;' + cfg.position + ':20px;z-index:999999;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;';
  var btn = document.createElement('button');
  btn.textContent = 'Chat';
  btn.style.cssText = 'width:56px;height:56px;border-radius:50%;border:none;cursor:pointer;color:#fff;font-weight:700;background:' + cfg.brandColor + ';box-shadow:0 8px 24px rgba(15,23,42,.25);';
  var box = document.createElement('div');
  box.style.cssText = 'display:none;width:340px;max-width:calc(100vw - 32px);height:460px;background:#fff;border-radius:16px;box-shadow:0 16px 40px rgba(15,23,42,.22);overflow:hidden;margin-bottom:12px;flex-direction:column;border:1px solid #e2e8f0;';
  var header = document.createElement('div');
  header.style.cssText = 'padding:14px 16px;color:#fff;font-weight:700;display:flex;justify-content:space-between;align-items:center;background:' + cfg.brandColor + ';';
  header.innerHTML = '<span></span><button type="button" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer;">&times;</button>';
  header.querySelector('span').textContent = cfg.name;
  var body = document.createElement('div');
  body.style.cssText = 'flex:1;padding:12px;overflow-y:auto;background:#f8fafc;display:flex;flex-direction:column;gap:8px;';
  var form = document.createElement('form');
  form.style.cssText = 'display:flex;gap:8px;padding:10px;border-top:1px solid #e2e8f0;background:#fff;';
  var input = document.createElement('input');
  input.type = 'text';
  input.placeholder = 'Type a message...';
  input.style.cssText = 'flex:1;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;outline:none;font-size:13px;';
  var sendBtn = document.createElement('button');
  sendBtn.type = 'submit';
  sendBtn.textContent = 'Send';
  sendBtn.style.cssText = 'padding:8px 14px;border:none;border-radius:8px;color:#fff;font-weight:600;cursor:pointer;background:' + cfg.brandColor + ';';
  form.appendChild(input);
  form.appendChild(sendBtn);
  box.appendChild(header);
  box.appendChild(body);
  box.appendChild(form);
  root.appendChild(box);
  root.appendChild(btn);
  document.body.appendChild(root);

  function addBubble(text, isUser, buttons) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:' + (isUser ? 'flex-end' : 'flex-start') + ';gap:6px;';
    var bubble = document.createElement('div');
    bubble.textContent = text;
    bubble.style.cssText = 'max-width:82%;padding:9px 12px;border-radius:12px;font-size:13px;line-height:1.45;white-space:pre-wrap;' + (isUser ? 'background:' + cfg.brandColor + ';color:#fff;' : 'background:#fff;color:#0f172a;border:1px solid #e2e8f0;');
    wrap.appendChild(bubble);
    if (!isUser && Array.isArray(buttons) && buttons.length) {
      var btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;';
      buttons.forEach(function (b) {
        var opt = document.createElement('button');
        opt.type = 'button';
        opt.textContent = b.title;
        opt.style.cssText = 'padding:6px 10px;border-radius:999px;border:1px solid ' + cfg.brandColor + ';background:#fff;color:' + cfg.brandColor + ';font-size:12px;font-weight:600;cursor:pointer;';
        opt.onclick = function () { sendText(b.id || b.title, b.title); };
        btnRow.appendChild(opt);
      });
      wrap.appendChild(btnRow);
    }
    body.appendChild(wrap);
    body.scrollTop = body.scrollHeight;
  }

  function sendText(rawText, displayText) {
    if (!rawText) return;
    addBubble(displayText || rawText, true);
    fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: rawText, visitorId: visitorId })
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.data && res.data.reply) {
          addBubble(res.data.reply, false, res.data.buttons || []);
        }
      })
      .catch(function () {
        addBubble('Connection error. Please try again.', false);
      });
  }

  addBubble(cfg.welcomeMessage, false);
  btn.onclick = function () { box.style.display = box.style.display === 'none' ? 'flex' : 'none'; };
  header.querySelector('button').onclick = function () { box.style.display = 'none'; };
  form.onsubmit = function (e) {
    e.preventDefault();
    var val = input.value.trim();
    if (!val) return;
    input.value = '';
    sendText(val, val);
  };
})();`;
}

module.exports = {
  listWidgets,
  saveWidget,
  deleteWidget,
  resolveWidgetByToken,
  isOriginAllowedForWidget,
  buildEmbedScript,
};
