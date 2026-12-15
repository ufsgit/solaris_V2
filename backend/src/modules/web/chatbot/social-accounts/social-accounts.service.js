const { pool } = require('../../../../../db');
const { encryptToken, decryptToken } = require('../../../../utils/crypto.util');

function mapAccountRow(row) {
  return {
    socialAccountId: row.social_account_id,
    campaignId: row.campaign_id ?? null,
    campaignName: row.campaign_name || null,
    platform: row.platform,
    accountName: row.account_name,
    phoneNumber: row.phone_number,
    phoneId: row.phone_id,
    accountId: row.account_id,
    verifyToken: row.verify_token,
    wabaId: row.waba_id,
    appId: row.app_id,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function listSocialAccounts(_companyId, platform = null) {
  const conditions = ['sa.is_deleted = 0'];
  const params = [];

  if (platform) {
    conditions.push('sa.platform = ?');
    params.push(platform);
  }

  const [rows] = await pool.query(
    `SELECT
       sa.social_account_id, sa.campaign_id, c.campaign_name, sa.platform, sa.account_name,
       sa.phone_number, sa.phone_id, sa.account_id, sa.verify_token, sa.waba_id, sa.app_id,
       sa.is_active, sa.created_at, sa.updated_at
     FROM social_accounts sa
     LEFT JOIN campaigns c ON c.campaign_id = sa.campaign_id AND c.is_deleted = 0
     WHERE ${conditions.join(' AND ')}
     ORDER BY sa.created_at DESC`,
    params
  );

  return rows.map(mapAccountRow);
}

async function saveSocialAccount(companyId, socialAccountId, payload) {
  const encrypted = payload.token ? encryptToken(payload.token) : null;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;
  const accountName = String(payload.accountName || '').trim();
  const campaignId = payload.campaignId ? Number(payload.campaignId) : null;
  let savedId = socialAccountId ? Number(socialAccountId) : null;

  if (campaignId) {
    const [campaignRows] = await pool.query(
      'SELECT campaign_id FROM campaigns WHERE campaign_id = ? AND is_deleted = 0 LIMIT 1',
      [campaignId]
    );
    if (campaignRows.length === 0) {
      const err = new Error('Selected campaign was not found.');
      err.statusCode = 400;
      throw err;
    }
  }

  if (!savedId) {
    const [result] = await pool.query(
      `INSERT INTO social_accounts (
         campaign_id, platform, account_name, phone_number, phone_id,
         account_id, token, verify_token, waba_id, app_id, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        campaignId,
        payload.platform,
        accountName,
        payload.phoneNumber || null,
        payload.phoneId || null,
        payload.accountId || null,
        encrypted,
        payload.verifyToken || null,
        payload.wabaId || null,
        payload.appId || null,
        isActive,
      ]
    );
    savedId = result.insertId;
  } else {
    const [result] = await pool.query(
      `UPDATE social_accounts
       SET
         campaign_id = IFNULL(?, campaign_id),
         platform = ?,
         account_name = ?,
         phone_number = ?,
         phone_id = ?,
         account_id = ?,
         token = IF(? IS NOT NULL AND ? <> '', ?, token),
         verify_token = ?,
         waba_id = ?,
         app_id = ?,
         is_active = ?
       WHERE social_account_id = ?
         AND is_deleted = 0`,
      [
        campaignId,
        payload.platform,
        accountName,
        payload.phoneNumber || null,
        payload.phoneId || null,
        payload.accountId || null,
        encrypted,
        encrypted,
        encrypted,
        payload.verifyToken || null,
        payload.wabaId || null,
        payload.appId || null,
        isActive,
        savedId,
      ]
    );

    if (result.affectedRows === 0) {
      const err = new Error('Social account not found.');
      err.statusCode = 404;
      throw err;
    }
  }

  const accounts = await listSocialAccounts(companyId);
  return (
    accounts.find((a) => a.socialAccountId === Number(savedId)) || {
      socialAccountId: savedId,
    }
  );
}

async function deleteSocialAccount(_companyId, socialAccountId) {
  const [result] = await pool.query(
    `UPDATE social_accounts
     SET is_deleted = 1, is_active = 0
     WHERE social_account_id = ?`,
    [socialAccountId]
  );
  if (result.affectedRows === 0) {
    const err = new Error('Social account not found.');
    err.statusCode = 404;
    throw err;
  }
  return { status: 'SUCCESS', affected_rows: result.affectedRows, message: 'Social account deleted.' };
}

function resolveTokenWithFallback(storedValue) {
  const decrypted = decryptToken(storedValue);
  if (decrypted && !String(decrypted).startsWith('enc:v1:')) {
    return decrypted;
  }
  return process.env.META_SYSTEM_USER_TOKEN || decrypted;
}

/**
 * Resolves an active Meta channel account for an inbound webhook and decrypts its token.
 */
async function resolveWebhookAccount(platform, lookupId) {
  if (!lookupId) return null;
  const lookupCol = platform === 'whatsapp' ? 'phone_id' : 'account_id';
  const [rows] = await pool.query(
    `SELECT
       social_account_id, campaign_id, platform, account_name,
       phone_number, phone_id, account_id, token, verify_token, waba_id, app_id
     FROM social_accounts
     WHERE platform = ?
       AND is_active = 1
       AND is_deleted = 0
       AND \`${lookupCol}\` = ?
     LIMIT 1`,
    [platform, lookupId]
  );
  const account = rows[0];
  if (!account) return null;
  return {
    ...account,
    token: resolveTokenWithFallback(account.token),
  };
}

/**
 * Validates a Meta GET webhook hub.verify_token against social_accounts or env verify tokens.
 */
async function verifyWebhookChallengeToken(platform, verifyToken) {
  if (!verifyToken) return false;
  if (
    (process.env.META_VERIFY_TOKEN && verifyToken === process.env.META_VERIFY_TOKEN) ||
    (process.env.META_WEBHOOK_VERIFY_TOKEN && verifyToken === process.env.META_WEBHOOK_VERIFY_TOKEN)
  ) {
    return true;
  }
  const isUnified = !platform || platform === 'meta';
  const [rows] = await pool.query(
    `SELECT social_account_id
     FROM social_accounts
     WHERE ${isUnified ? '1 = 1' : 'platform = ?'}
       AND verify_token = ? AND is_active = 1 AND is_deleted = 0
     LIMIT 1`,
    isUnified ? [verifyToken] : [platform, verifyToken]
  );
  return rows.length > 0;
}

/**
 * Loads an active social account (with decrypted token) for sending outbound agent replies.
 */
async function getAccountForOutbound(_companyId, platform, socialAccountId = null) {
  if (socialAccountId) {
    const [rows] = await pool.query(
      `SELECT * FROM social_accounts
       WHERE social_account_id = ? AND is_active = 1 AND is_deleted = 0
       LIMIT 1`,
      [socialAccountId]
    );
    if (rows.length > 0) {
      return { ...rows[0], token: resolveTokenWithFallback(rows[0].token) };
    }
  }

  const [fallbackRows] = await pool.query(
    `SELECT * FROM social_accounts
     WHERE platform = ? AND is_active = 1 AND is_deleted = 0
     ORDER BY social_account_id ASC
     LIMIT 1`,
    [platform]
  );
  if (fallbackRows.length === 0) return null;
  return { ...fallbackRows[0], token: resolveTokenWithFallback(fallbackRows[0].token) };
}

module.exports = {
  listSocialAccounts,
  saveSocialAccount,
  deleteSocialAccount,
  resolveWebhookAccount,
  verifyWebhookChallengeToken,
  getAccountForOutbound,
};
