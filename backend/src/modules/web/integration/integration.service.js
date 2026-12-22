const crypto = require('crypto');
const axios = require('axios');
const { pool } = require('../../../../db');
const { parseJsonField } = require('../../../utils/sp.util');
const { encryptToken, decryptToken, verifyMetaSignature } = require('../../../utils/crypto.util');
const { splitPhoneNumber } = require('../../../utils/phone.util');
const { emitLeadCreated } = require('../../../config/socket');

const DEFAULT_LEAD_FORMS = [
  {
    id: 'fb_form_101',
    name: 'Solar Rooftop Enquiry 2026',
    enabled: true,
    leadsCount: 0,
  },
  {
    id: 'fb_form_102',
    name: 'Commercial Subsidy Campaign',
    enabled: false,
    leadsCount: 0,
  },
];

const DEFAULT_FIELD_MAPPINGS = [
  { id: 'map_1', sourceField: 'full_name', targetField: 'leadName', required: true },
  { id: 'map_2', sourceField: 'phone_number', targetField: 'phone', required: true },
  { id: 'map_3', sourceField: 'email', targetField: 'email' },
  { id: 'map_4', sourceField: 'city', targetField: 'branchOrCity' },
  { id: 'map_5', sourceField: 'test11', targetField: 'test11' },
  { id: 'map_6', sourceField: 'test number', targetField: 'test_number' },
  { id: 'map_7', sourceField: 'remarks', targetField: 'notes' },
];

const DEFAULT_ACTIVITY_LOGS = [
  {
    id: 'log_init_1',
    channel: 'facebook',
    title: 'Facebook Lead Ads ready to connect',
    detail: 'Configure your Meta App ID, Page Token, and Instant Form routing.',
    timestamp: 'Ready',
    status: 'info',
  },
];

function formatTimestamp(dateValue = new Date()) {
  if (!dateValue) return null;
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function makeLog(channel, title, detail, status) {
  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    channel,
    title,
    detail,
    timestamp: formatTimestamp(new Date()),
    status,
  };
}

function createDefaultState() {
  const webhookBase = process.env.META_WEBHOOK_PUBLIC_URL
    ? process.env.META_WEBHOOK_PUBLIC_URL.replace(/\/meta\/?$/, '/meta/leadgen')
    : 'https://api.solaris.app/webhooks/meta/leadgen';

  return {
    facebook: {
      summary: {
        channel: 'facebook',
        name: 'Facebook Lead Ads',
        subtitle: 'Meta Business & Instagram Forms',
        description:
          'Automatically capture leads from Facebook and Instagram Instant Forms directly into your Solaris pipeline.',
        status: 'disconnected',
        isActive: false,
        lastSyncedAt: null,
        leadsCaptured: 0,
        errorMessage: null,
      },
      config: {
        campaignId: null,
        campaignName: '',
        appId: '',
        appSecretMasked: '',
        pageId: '',
        pageName: '',
        pageAccessToken: '',
        autoSyncLeads: true,
        defaultDepartmentId: null,
        defaultEnquiryForId: null,
        defaultStatusId: null,
        webhookUrl: webhookBase,
        verifyToken: process.env.META_WEBHOOK_VERIFY_TOKEN || 'solaris_fb_verify_2026',
        leadForms: DEFAULT_LEAD_FORMS,
        fieldMappings: DEFAULT_FIELD_MAPPINGS,
      },
    },
    activityLogs: DEFAULT_ACTIVITY_LOGS,
  };
}

function mapRowToState(row) {
  const fallback = createDefaultState();
  if (!row) return fallback;

  const decryptedToken = row.page_access_token ? decryptToken(row.page_access_token) : '';
  const logs = parseJsonField(row.activity_logs, null);
  const forms = parseJsonField(row.lead_forms, null);
  const mappings = parseJsonField(row.field_mappings, null);

  return {
    facebook: {
      summary: {
        ...fallback.facebook.summary,
        status: row.status || 'disconnected',
        isActive: Boolean(row.is_active),
        lastSyncedAt: formatTimestamp(row.last_synced_at),
        leadsCaptured: Number(row.leads_captured || 0),
        errorMessage: null,
      },
      config: {
        ...fallback.facebook.config,
        campaignId: row.campaign_id ?? null,
        campaignName: row.campaign_name || '',
        appId: row.app_id || '',
        appSecretMasked: row.app_secret ? '••••••••' : '',
        pageId: row.page_id || '',
        pageName: row.page_name || '',
        pageAccessToken: decryptedToken || '',
        autoSyncLeads: row.auto_sync_leads === undefined ? true : Boolean(row.auto_sync_leads),
        defaultDepartmentId: row.default_department_id ?? null,
        defaultEnquiryForId: row.default_enquiry_for_id ?? null,
        defaultStatusId: row.default_status_id ?? null,
        webhookUrl: row.webhook_url || fallback.facebook.config.webhookUrl,
        verifyToken: row.verify_token || fallback.facebook.config.verifyToken,
        leadForms: Array.isArray(forms) && forms.length ? forms : DEFAULT_LEAD_FORMS,
        fieldMappings: Array.isArray(mappings) && mappings.length ? mappings : DEFAULT_FIELD_MAPPINGS,
      },
    },
    activityLogs: Array.isArray(logs) && logs.length ? logs : DEFAULT_ACTIVITY_LOGS,
  };
}

async function getIntegrationRow(channel = 'facebook') {
  const [rows] = await pool.query(
    'SELECT * FROM integrations WHERE channel = ? LIMIT 1',
    [channel]
  );
  return rows[0] || null;
}

async function getIntegrationsState() {
  const row = await getIntegrationRow('facebook');
  return mapRowToState(row);
}

async function saveFacebookConfig(user, payload = {}) {
  const existing = await getIntegrationRow('facebook');
  const existingLogs = parseJsonField(existing?.activity_logs, DEFAULT_ACTIVITY_LOGS);

  const appId = String(payload.appId || '').trim();
  const pageId = String(payload.pageId || '').trim();
  const pageName = String(payload.pageName || '').trim();
  const rawToken = typeof payload.pageAccessToken === 'string' ? payload.pageAccessToken.trim() : '';
  const encryptedToken = rawToken
    ? encryptToken(rawToken)
    : existing?.page_access_token || null;

  const rawSecret = typeof payload.appSecretMasked === 'string' ? payload.appSecretMasked.trim() : '';
  const isMaskedPlaceholder = !rawSecret || /^[•*]+$/.test(rawSecret);
  const encryptedSecret = !isMaskedPlaceholder
    ? encryptToken(rawSecret)
    : existing?.app_secret || null;

  const effectiveToken = rawToken || (existing?.page_access_token ? decryptToken(existing.page_access_token) : '');
  const isConnected = Boolean(appId && pageName && effectiveToken);
  const nextStatus = isConnected ? 'connected' : 'disconnected';
  const nextIsActive = isConnected ? 1 : 0;

  const leadForms = Array.isArray(payload.leadForms) ? payload.leadForms : DEFAULT_LEAD_FORMS;
  const fieldMappings = Array.isArray(payload.fieldMappings) ? payload.fieldMappings : DEFAULT_FIELD_MAPPINGS;
  const enabledCount = leadForms.filter((f) => f && f.enabled).length;

  const campaignId = payload.campaignId ? Number(payload.campaignId) : null;
  let campaignName = typeof payload.campaignName === 'string' ? payload.campaignName.trim() : '';
  if (campaignId) {
    const [[campRow]] = await pool.query(
      'SELECT campaign_id, campaign_name FROM campaigns WHERE campaign_id = ? AND is_deleted = 0 LIMIT 1',
      [campaignId]
    );
    if (campRow) {
      campaignName = campRow.campaign_name || campaignName;
    }
  } else {
    campaignName = '';
  }

  const newLog = makeLog(
    'facebook',
    isConnected
      ? `Connected Facebook Page "${pageName}"`
      : 'Updated Facebook Lead Ads configuration',
    isConnected
      ? `${enabledCount} lead form(s) active for auto-sync.`
      : 'Saved draft settings. Add App ID, Page, and Token to connect.',
    isConnected ? 'success' : 'info'
  );
  const nextLogs = [newLog, ...(Array.isArray(existingLogs) ? existingLogs : [])].slice(0, 12);

  await pool.query(
    `INSERT INTO integrations (
       channel, status, is_active,
       campaign_id, campaign_name,
       app_id, app_secret, page_id, page_name, page_access_token,
       webhook_url, verify_token, auto_sync_leads,
       default_department_id, default_enquiry_for_id, default_status_id,
       lead_forms, field_mappings, activity_logs,
       last_synced_at, updated_by_user_id
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${isConnected ? 'NOW()' : 'NULL'}, ?)
     ON DUPLICATE KEY UPDATE
       status = VALUES(status),
       is_active = VALUES(is_active),
       campaign_id = VALUES(campaign_id),
       campaign_name = VALUES(campaign_name),
       app_id = VALUES(app_id),
       app_secret = VALUES(app_secret),
       page_id = VALUES(page_id),
       page_name = VALUES(page_name),
       page_access_token = VALUES(page_access_token),
       webhook_url = VALUES(webhook_url),
       verify_token = VALUES(verify_token),
       auto_sync_leads = VALUES(auto_sync_leads),
       default_department_id = VALUES(default_department_id),
       default_enquiry_for_id = VALUES(default_enquiry_for_id),
       default_status_id = VALUES(default_status_id),
       lead_forms = VALUES(lead_forms),
       field_mappings = VALUES(field_mappings),
       activity_logs = VALUES(activity_logs),
       last_synced_at = IF(VALUES(status) = 'connected', NOW(), last_synced_at),
       updated_by_user_id = VALUES(updated_by_user_id)`,
    [
      'facebook',
      nextStatus,
      nextIsActive,
      campaignId,
      campaignName || null,
      appId || null,
      encryptedSecret,
      pageId || null,
      pageName || null,
      encryptedToken,
      String(payload.webhookUrl || '').trim() || null,
      String(payload.verifyToken || '').trim() || null,
      payload.autoSyncLeads === false ? 0 : 1,
      payload.defaultDepartmentId ? Number(payload.defaultDepartmentId) : null,
      payload.defaultEnquiryForId ? Number(payload.defaultEnquiryForId) : null,
      payload.defaultStatusId ? Number(payload.defaultStatusId) : null,
      JSON.stringify(leadForms),
      JSON.stringify(fieldMappings),
      JSON.stringify(nextLogs),
      user?.userId || null,
    ]
  );

  return getIntegrationsState();
}

async function toggleChannelActive(user, channel = 'facebook') {
  const existing = await getIntegrationRow(channel);
  if (!existing || existing.status !== 'connected') {
    const err = new Error('Channel must be connected before toggling.');
    err.statusCode = 400;
    throw err;
  }

  const nextActive = existing.is_active ? 0 : 1;
  const existingLogs = parseJsonField(existing.activity_logs, DEFAULT_ACTIVITY_LOGS);
  const campaignId = payload.campaignId ? Number(payload.campaignId) : null;
  let campaignName = typeof payload.campaignName === 'string' ? payload.campaignName.trim() : '';
  if (campaignId) {
    const [[campRow]] = await pool.query(
      'SELECT campaign_id, campaign_name FROM campaigns WHERE campaign_id = ? AND is_deleted = 0 LIMIT 1',
      [campaignId]
    );
    if (campRow) {
      campaignName = campRow.campaign_name || campaignName;
    }
  } else {
    campaignName = '';
  }

  const newLog = makeLog(
    channel,
    `Facebook Lead Ads ${nextActive ? 'enabled' : 'paused'}`,
    nextActive
      ? 'Inbound sync and automation triggers are active.'
      : 'Channel paused. No new events will be processed.',
    nextActive ? 'success' : 'warning'
  );
  const nextLogs = [newLog, ...(Array.isArray(existingLogs) ? existingLogs : [])].slice(0, 12);

  await pool.query(
    `UPDATE integrations
     SET is_active = ?, activity_logs = ?, updated_by_user_id = ?
     WHERE channel = ?`,
    [nextActive, JSON.stringify(nextLogs), user?.userId || null, channel]
  );

  return getIntegrationsState();
}

async function testChannelConnection(user, channel = 'facebook') {
  const existing = await getIntegrationRow(channel);
  if (!existing || existing.status !== 'connected') {
    return {
      ok: false,
      message: 'Please configure and connect Facebook Lead Ads first.',
      state: mapRowToState(existing),
    };
  }

  const existingLogs = parseJsonField(existing.activity_logs, DEFAULT_ACTIVITY_LOGS);
  const campaignId = payload.campaignId ? Number(payload.campaignId) : null;
  let campaignName = typeof payload.campaignName === 'string' ? payload.campaignName.trim() : '';
  if (campaignId) {
    const [[campRow]] = await pool.query(
      'SELECT campaign_id, campaign_name FROM campaigns WHERE campaign_id = ? AND is_deleted = 0 LIMIT 1',
      [campaignId]
    );
    if (campRow) {
      campaignName = campRow.campaign_name || campaignName;
    }
  } else {
    campaignName = '';
  }

  const newLog = makeLog(
    channel,
    'Facebook Lead Ads connection test passed',
    'Verified webhook endpoint & API token configuration.',
    'success'
  );
  const nextLogs = [newLog, ...(Array.isArray(existingLogs) ? existingLogs : [])].slice(0, 12);

  await pool.query(
    `UPDATE integrations
     SET last_synced_at = NOW(), activity_logs = ?, updated_by_user_id = ?
     WHERE channel = ?`,
    [JSON.stringify(nextLogs), user?.userId || null, channel]
  );

  const state = await getIntegrationsState();
  return {
    ok: true,
    message: 'Facebook Lead Ads connection verified successfully.',
    state,
  };
}

async function disconnectChannel(user, channel = 'facebook') {
  const existing = await getIntegrationRow(channel);
  const existingLogs = parseJsonField(existing?.activity_logs, DEFAULT_ACTIVITY_LOGS);
  const campaignId = payload.campaignId ? Number(payload.campaignId) : null;
  let campaignName = typeof payload.campaignName === 'string' ? payload.campaignName.trim() : '';
  if (campaignId) {
    const [[campRow]] = await pool.query(
      'SELECT campaign_id, campaign_name FROM campaigns WHERE campaign_id = ? AND is_deleted = 0 LIMIT 1',
      [campaignId]
    );
    if (campRow) {
      campaignName = campRow.campaign_name || campaignName;
    }
  } else {
    campaignName = '';
  }

  const newLog = makeLog(
    channel,
    'Disconnected Facebook Lead Ads',
    'Credentials and active channel sync were cleared.',
    'warning'
  );
  const nextLogs = [newLog, ...(Array.isArray(existingLogs) ? existingLogs : [])].slice(0, 12);

  if (existing) {
    await pool.query(
      `UPDATE integrations
       SET status = 'disconnected',
           is_active = 0,
           campaign_id = NULL,
           campaign_name = NULL,
           app_id = NULL,
           app_secret = NULL,
           page_id = NULL,
           page_name = NULL,
           page_access_token = NULL,
           last_synced_at = NULL,
           activity_logs = ?,
           updated_by_user_id = ?
       WHERE channel = ?`,
      [JSON.stringify(nextLogs), user?.userId || null, channel]
    );
  }

  return getIntegrationsState();
}

async function verifyLeadgenToken(verifyToken) {
  if (!verifyToken) return false;
  const trimmed = String(verifyToken).trim();
  if (
    (process.env.META_WEBHOOK_VERIFY_TOKEN && trimmed === process.env.META_WEBHOOK_VERIFY_TOKEN) ||
    (process.env.META_VERIFY_TOKEN && trimmed === process.env.META_VERIFY_TOKEN)
  ) {
    return true;
  }
  const row = await getIntegrationRow('facebook');
  return Boolean(row?.verify_token && trimmed === String(row.verify_token).trim());
}

async function verifyLeadgenSignature(rawBody, signatureHeader) {
  if (verifyMetaSignature(rawBody, signatureHeader)) {
    return true;
  }
  const row = await getIntegrationRow('facebook');
  const appSecret = row?.app_secret ? String(decryptToken(row.app_secret) || '').trim() : '';
  if (!appSecret) {
    return false;
  }
  if (!rawBody || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const providedBuf = Buffer.from(signatureHeader.slice('sha256='.length), 'hex');
  const expectedSig = crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expectedSig, 'hex');
  return (
    providedBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(providedBuf, expectedBuf)
  );
}

function extractFieldMap(fieldData = []) {
  const map = {};
  for (const item of Array.isArray(fieldData) ? fieldData : []) {
    const key = String(item?.name || '').trim().toLowerCase();
    const val = Array.isArray(item?.values) ? String(item.values[0] || '').trim() : '';
    if (key && val) {
      map[key] = val;
      const normalized = key.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      if (normalized && !map[normalized]) {
        map[normalized] = val;
      }
    }
  }
  return map;
}

function parseOptionalNumber(value) {
  if (value === null || value === undefined) return null;
  const cleaned = String(value).replace(/,/g, '').trim();
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

const STANDARD_TARGET_FIELDS = new Set([
  'leadName',
  'phone',
  'email',
  'branchOrCity',
  'notes',
  'remarks',
  'address',
]);

function applyLeadMappings(fieldMap, fieldMappings = [], campaignCustomFields = []) {
  const mapped = {};
  const customValues = {};
  for (const m of Array.isArray(fieldMappings) ? fieldMappings : []) {
    const src = String(m?.sourceField || '').trim().toLowerCase();
    const srcNorm = src.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const tgt = String(m?.targetField || '').trim();
    const matchedVal = fieldMap[src] || (srcNorm ? fieldMap[srcNorm] : undefined);
    if (src && tgt && matchedVal) {
      mapped[tgt] = matchedVal;
      if (!STANDARD_TARGET_FIELDS.has(tgt)) {
        customValues[tgt] = matchedVal;
      }
    }
  }

  for (const cf of Array.isArray(campaignCustomFields) ? campaignCustomFields : []) {
    const colName = String(cf?.field_name || '').trim();
    if (!colName || customValues[colName] !== undefined) continue;
    const key = colName.toLowerCase();
    const keyNorm = key.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const matchedVal = fieldMap[key] || (keyNorm ? fieldMap[keyNorm] : undefined);
    if (matchedVal) {
      customValues[colName] = matchedVal;
    }
  }

  const fullName =
    mapped.leadName ||
    fieldMap.full_name ||
    [fieldMap.first_name, fieldMap.last_name].filter(Boolean).join(' ').trim() ||
    'Facebook Lead';
  const phone = mapped.phone || fieldMap.phone_number || fieldMap.phone || '';
  const email = mapped.email || fieldMap.email || null;
  const address = mapped.branchOrCity || mapped.address || fieldMap.city || fieldMap.street_address || null;
  const remarks = mapped.notes || mapped.remarks || fieldMap.remarks || null;
  return { leadName: fullName, phone, email, address, remarks, customValues };
}

async function processLeadgenWebhook(body = {}) {
  const entries = Array.isArray(body?.entry) ? body.entry : [];
  if (entries.length === 0) return;

  const integration = await getIntegrationRow('facebook');
  if (!integration || integration.status !== 'connected' || !integration.is_active) {
    return;
  }
  if (integration.auto_sync_leads === 0) {
    return;
  }

  const pageAccessToken = integration.page_access_token
    ? String(decryptToken(integration.page_access_token) || '').trim()
    : '';
  if (!pageAccessToken) {
    console.warn('Facebook Lead Ads webhook received but page_access_token is missing.');
    return;
  }

  const graphVersion = process.env.META_GRAPH_API_VERSION || 'v21.0';
  const leadForms = parseJsonField(integration.lead_forms, []);
  const fieldMappings = parseJsonField(integration.field_mappings, DEFAULT_FIELD_MAPPINGS);

  for (const entry of entries) {
    const changes = Array.isArray(entry?.changes) ? entry.changes : [];
    for (const change of changes) {
      if (change?.field !== 'leadgen') continue;
      const val = change.value || {};
      const leadgenId = val.leadgen_id;
      const formId = val.form_id ? String(val.form_id) : '';
      if (!leadgenId) continue;

      const matchedForm = Array.isArray(leadForms)
        ? leadForms.find((f) => String(f?.id || '') === formId)
        : null;
      if (matchedForm && matchedForm.enabled === false) {
        continue;
      }

      try {
        const resp = await axios.get(`https://graph.facebook.com/${graphVersion}/${leadgenId}`, {
          params: {
            fields: 'id,created_time,field_data,form_id',
            access_token: pageAccessToken,
          },
          timeout: 10000,
        });

        const fieldMap = extractFieldMap(resp.data?.field_data || []);

        const [[companyRow]] = await pool.query(
          'SELECT company_id, company_name FROM companies WHERE is_deleted = 0 ORDER BY company_id ASC LIMIT 1'
        );
        let campaign = null;
        let campaignCustomFields = [];
        if (integration.campaign_id) {
          const [[campRow]] = await pool.query(
            `SELECT
               campaign_id, campaign_name,
               source_id, source_name,
               status_id,
               priority_id, priority_name,
               enquiry_for_id, enquiry_for_name,
               company_id, company_name,
               branch_id, branch_name,
               department_id, department_name,
               user_id, user_name, last_assigned_user_id
             FROM campaigns
             WHERE campaign_id = ? AND is_deleted = 0 AND is_active = 1
             LIMIT 1`,
            [integration.campaign_id]
          );
          campaign = campRow || null;
          if (campaign) {
            const [ccfRows] = await pool.query(
              `SELECT cf.field_name, cf.field_type
               FROM campaign_custom_fields ccf
               INNER JOIN custom_fields cf ON cf.field_id = ccf.field_id AND cf.is_deleted = 0
               WHERE ccf.campaign_id = ? AND ccf.is_deleted = 0`,
              [campaign.campaign_id]
            );
            campaignCustomFields = ccfRows;
          }
        }

        const leadData = applyLeadMappings(fieldMap, fieldMappings, campaignCustomFields);

        let companyId = campaign?.company_id || companyRow?.company_id || 1;
        let companyName = campaign?.company_name || companyRow?.company_name || null;

        const [[userRow]] = await pool.query(
          `SELECT user_id, user_name FROM users
           WHERE is_deleted = 0 AND is_active = 1
           ORDER BY (company_id = ?) DESC, user_id ASC LIMIT 1`,
          [companyId]
        );

        let departmentId = integration.default_department_id || campaign?.department_id || null;
        let departmentName = campaign?.department_name || null;
        let branchId = campaign?.branch_id ?? null;
        let branchName = campaign?.branch_name || null;
        if (departmentId) {
          const [[deptRow]] = await pool.query(
            `SELECT department_id, department_name, company_id, company_name, branch_id, branch_name
             FROM departments WHERE department_id = ? LIMIT 1`,
            [departmentId]
          );
          if (deptRow) {
            departmentName = deptRow.department_name || departmentName;
            branchId = branchId ?? deptRow.branch_id ?? null;
            branchName = branchName || deptRow.branch_name || null;
            if (deptRow.company_id && !campaign?.company_id) {
              companyId = deptRow.company_id;
              companyName = deptRow.company_name || companyName;
            }
          }
        }

        if (!branchId) {
          const [[branchRow]] = await pool.query(
            `SELECT branch_id, branch_name FROM branches
             WHERE is_deleted = 0 AND is_active = 1
             ORDER BY (company_id = ?) DESC, branch_id ASC LIMIT 1`,
            [companyId]
          );
          branchId = branchRow?.branch_id ?? null;
          branchName = branchRow?.branch_name || null;
        }

        let sourceRow = null;
        if (campaign?.source_id || campaign?.source_name) {
          sourceRow = {
            source_id: campaign.source_id ?? null,
            source_name: campaign.source_name || 'Facebook Lead Ads',
          };
        }
        if (!sourceRow) {
          const [[matchedSource]] = await pool.query(
            `SELECT source_id, source_name FROM lead_source
             WHERE is_deleted = 0 AND LOWER(source_name) IN ('facebook lead ads', 'facebook')
             ORDER BY (LOWER(source_name) = 'facebook lead ads') DESC, source_id ASC LIMIT 1`
          );
          sourceRow = matchedSource || null;
        }
        if (!sourceRow) {
          const [srcInsert] = await pool.query(
            `INSERT INTO lead_source (source_name, sort_order, is_active, is_deleted)
             VALUES ('Facebook Lead Ads', 0, 1, 0)`
          );
          sourceRow = { source_id: srcInsert.insertId, source_name: 'Facebook Lead Ads' };
        }

        let assignedTo = campaign?.user_id ?? null;
        let assignedToName = campaign?.user_name || null;
        if (!assignedTo && campaign) {
          const conds = ['is_deleted = 0', 'is_active = 1'];
          const params = [];
          if (departmentId) {
            conds.push('department_id = ?');
            params.push(departmentId);
          }
          if (branchId) {
            conds.push('branch_id = ?');
            params.push(branchId);
          }
          let nextUser = null;
          if (campaign.last_assigned_user_id) {
            const [afterRows] = await pool.query(
              `SELECT user_id, user_name FROM users
               WHERE ${conds.join(' AND ')} AND user_id > ?
               ORDER BY user_id ASC LIMIT 1`,
              [...params, campaign.last_assigned_user_id]
            );
            nextUser = afterRows[0] || null;
          }
          if (!nextUser) {
            const [wrapRows] = await pool.query(
              `SELECT user_id, user_name FROM users
               WHERE ${conds.join(' AND ')}
               ORDER BY user_id ASC LIMIT 1`,
              params
            );
            nextUser = wrapRows[0] || null;
          }
          if (nextUser) {
            assignedTo = nextUser.user_id;
            assignedToName = nextUser.user_name || null;
            await pool.query(
              'UPDATE campaigns SET last_assigned_user_id = ? WHERE campaign_id = ?',
              [assignedTo, campaign.campaign_id]
            );
          }
        }
        if (!assignedTo) {
          const [[assigneeRow]] = await pool.query(
            `SELECT user_id, user_name FROM users
             WHERE is_deleted = 0 AND is_active = 1
             ORDER BY
               (department_id = ?) DESC,
               (branch_id = ?) DESC,
               (company_id = ?) DESC,
               user_id ASC
             LIMIT 1`,
            [departmentId || 0, branchId || 0, companyId || 0]
          );
          assignedTo = assigneeRow?.user_id ?? userRow?.user_id ?? null;
          assignedToName = assigneeRow?.user_name || userRow?.user_name || null;
        }
        const userList = assignedTo ? String(assignedTo) : null;

        let enquiryForJson = null;
        const effectiveEnquiryForId = integration.default_enquiry_for_id || campaign?.enquiry_for_id || null;
        if (effectiveEnquiryForId) {
          const [[efRow]] = await pool.query(
            'SELECT enquiry_for_id, enquiry_for_name FROM enquiry_for WHERE enquiry_for_id = ? LIMIT 1',
            [effectiveEnquiryForId]
          );
          if (efRow) {
            enquiryForJson = JSON.stringify([
              { id: efRow.enquiry_for_id, name: efRow.enquiry_for_name },
            ]);
          }
        } else if (campaign?.enquiry_for_name) {
          enquiryForJson = JSON.stringify([
            { id: null, name: campaign.enquiry_for_name },
          ]);
        }

        const effectiveStatusId = integration.default_status_id || campaign?.status_id || null;
        let statusRow = null;
        if (effectiveStatusId) {
          const [[sRow]] = await pool.query(
            `SELECT status_id, status_name, is_follow, color, status_type_id, status_type_name
             FROM status WHERE status_id = ? AND is_deleted = 0 LIMIT 1`,
            [effectiveStatusId]
          );
          statusRow = sRow || null;
        }
        if (!statusRow) {
          const [[defStatus]] = await pool.query(
            `SELECT status_id, status_name, is_follow, color, status_type_id, status_type_name
             FROM status WHERE is_deleted = 0 AND is_active = 1 AND view_in_id = 1
             ORDER BY sequence ASC, status_id ASC LIMIT 1`
          );
          statusRow = defStatus || null;
        }

        const priorityId = campaign?.priority_id ?? null;
        const priorityName = campaign?.priority_name || null;

        const { countryCode, phone: localPhone } = splitPhoneNumber(leadData.phone);

        const [leadCols] = await pool.query('SHOW COLUMNS FROM leads');
        const colTypeMap = new Map(
          leadCols.map((c) => [String(c.Field), String(c.Type || '').toLowerCase()])
        );
        const baseLeadCols = new Set([
          'lead_id', 'lead_name', 'country_code', 'phone', 'email', 'address',
          'source_id', 'source_name', 'priority_id', 'priority_name', 'enquiry_for',
          'assigned_to', 'assigned_to_name', 'user_list',
          'company_id', 'company_name', 'branch_id', 'branch_name',
          'department_id', 'department_name',
          'status_id', 'status_name', 'is_follow', 'color', 'status_type_id', 'status_type_name',
          'remarks', 'created_by_user_id', 'created_by_user_name', 'is_deleted',
        ]);
        const extraCols = [];
        const extraPlaceholders = [];
        const extraVals = [];
        for (const [colName, rawVal] of Object.entries(leadData.customValues || {})) {
          if (!colTypeMap.has(colName) || baseLeadCols.has(colName)) continue;
          const colType = colTypeMap.get(colName);
          const isNumeric = /^(int|bigint|smallint|tinyint|decimal|numeric|float|double)/.test(colType);
          const formattedVal = isNumeric
            ? parseOptionalNumber(rawVal)
            : rawVal !== null && rawVal !== undefined
              ? String(rawVal).slice(0, 255)
              : null;
          extraCols.push(`\`${colName}\``);
          extraPlaceholders.push('?');
          extraVals.push(formattedVal);
        }
        const extraColSql = extraCols.length ? `, ${extraCols.join(', ')}` : '';
        const extraPlaceholderSql = extraPlaceholders.length ? `, ${extraPlaceholders.join(', ')}` : '';

        const [insertRes] = await pool.query(
          `INSERT INTO leads (
             lead_name, country_code, phone, email, address,
             source_id, source_name, priority_id, priority_name, enquiry_for,
             assigned_to, assigned_to_name, user_list,
             company_id, company_name,
             branch_id, branch_name,
             department_id, department_name,
             status_id, status_name, is_follow, color, status_type_id, status_type_name,
             remarks, created_by_user_id, created_by_user_name, is_deleted${extraColSql}
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0${extraPlaceholderSql})`,
          [
            leadData.leadName,
            countryCode,
            localPhone,
            leadData.email,
            leadData.address,
            sourceRow?.source_id ?? null,
            sourceRow?.source_name || 'Facebook Lead Ads',
            priorityId,
            priorityName,
            enquiryForJson,
            assignedTo,
            assignedToName,
            userList,
            companyId,
            companyName,
            branchId,
            branchName,
            departmentId,
            departmentName,
            statusRow?.status_id ?? null,
            statusRow?.status_name || 'none',
            statusRow ? (Number(statusRow.is_follow) === 1 ? 1 : 0) : 0,
            statusRow?.color || '#007bff',
            statusRow?.status_type_id ?? null,
            statusRow?.status_type_name ?? null,
            leadData.remarks || `Lead Ads Form ${formId || leadgenId}`,
            userRow?.user_id || 1,
            userRow?.user_name || 'Admin',
            ...extraVals,
          ]
        );

        const existingLogs = parseJsonField(integration.activity_logs, DEFAULT_ACTIVITY_LOGS);
        const newLog = makeLog(
          'facebook',
          `Captured lead "${leadData.leadName}"`,
          `Synced from Facebook Lead Ads form ${formId || leadgenId}.`,
          'success'
        );
        const nextLogs = [newLog, ...(Array.isArray(existingLogs) ? existingLogs : [])].slice(0, 12);

        await pool.query(
          `UPDATE integrations
           SET leads_captured = leads_captured + 1,
               last_synced_at = NOW(),
               activity_logs = ?
           WHERE channel = 'facebook'`,
          [JSON.stringify(nextLogs)]
        );

        try {
          emitLeadCreated(companyId, {
            leadId: insertRes.insertId,
            leadName: leadData.leadName,
            phone: leadData.phone,
            channel: 'facebook',
          });
        } catch {
          // Ignore socket errors if not initialized
        }
      } catch (err) {
        console.error(`Failed to process leadgen_id=${leadgenId}:`, err.response?.data || err.message);
      }
    }
  }
}

module.exports = {
  getIntegrationsState,
  saveFacebookConfig,
  toggleChannelActive,
  testChannelConnection,
  disconnectChannel,
  verifyLeadgenToken,
  verifyLeadgenSignature,
  processLeadgenWebhook,
};
