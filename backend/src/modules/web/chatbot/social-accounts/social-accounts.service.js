const { pool } = require('../../../../../db');
const { encryptToken, decryptToken } = require('../../../../utils/crypto.util');

function mapAccountRow(row) {
  return {
    socialAccountId: row.social_account_id,
    companyId: row.company_id,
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

async function listSocialAccounts(companyId, platform = null) {
  const conditions = ['company_id = ?', 'is_deleted = 0'];
  const params = [companyId];

  if (platform) {
    conditions.push('platform = ?');
    params.push(platform);
  }

  const [rows] = await pool.query(
    `SELECT
       social_account_id, company_id, platform, account_name, phone_number,
       phone_id, account_id, verify_token, waba_id, app_id,
       is_active, created_at, updated_at
     FROM social_accounts
     WHERE ${conditions.join(' AND ')}
     ORDER BY created_at DESC`,
    params
  );

  return rows.map(mapAccountRow);
}

async function saveSocialAccount(companyId, socialAccountId, payload) {
  const encrypted = payload.token ? encryptToken(payload.token) : null;
  const isActive = payload.isActive === undefined ? 1 : payload.isActive ? 1 : 0;
  const accountName = String(payload.accountName || '').trim();
  let savedId = socialAccountId ? Number(socialAccountId) : null;

  if (!savedId) {
    const [result] = await pool.query(
      `INSERT INTO social_accounts (
         company_id, platform, account_name, phone_number, phone_id,
         account_id, token, verify_token, waba_id, app_id, is_active
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        companyId,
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
         AND company_id = ?
         AND is_deleted = 0`,
      [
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
        companyId,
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

async function deleteSocialAccount(companyId, socialAccountId) {
  const [result] = await pool.query(
    `UPDATE social_accounts
     SET is_deleted = 1, is_active = 0
     WHERE social_account_id = ? AND company_id = ?`,
    [socialAccountId, companyId]
  );
  if (result.affectedRows === 0) {
    const err = new Error('Social account not found.');
    err.statusCode = 404;
    throw err;
  }
  return { status: 'SUCCESS', affected_rows: result.affectedRows, message: 'Social account deleted.' };
}

/**
 * Resolves an active Meta channel account for an inbound webhook and decrypts its token.
 */
async function resolveWebhookAccount(platform, lookupId) {
  if (!lookupId) return null;
  const lookupCol = platform === 'whatsapp' ? 'phone_id' : 'account_id';
  const [rows] = await pool.query(
    `SELECT
       social_account_id, company_id, platform, account_name,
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
    token: decryptToken(account.token),
  };
}

/**
 * Validates a Meta GET webhook hub.verify_token against social_accounts or env META_VERIFY_TOKEN.
 */
async function verifyWebhookChallengeToken(platform, verifyToken) {
  if (!verifyToken) return false;
  if (process.env.META_VERIFY_TOKEN && verifyToken === process.env.META_VERIFY_TOKEN) {
    return true;
  }
  const [rows] = await pool.query(
    `SELECT social_account_id
     FROM social_accounts
     WHERE platform = ? AND verify_token = ? AND is_active = 1 AND is_deleted = 0
     LIMIT 1`,
    [platform, verifyToken]
  );
  return rows.length > 0;
}

/**
 * Loads an active social account (with decrypted token) for sending outbound agent replies.
 */
async function getAccountForOutbound(companyId, platform, socialAccountId = null) {
  if (socialAccountId) {
    const [rows] = await pool.query(
      `SELECT * FROM social_accounts
       WHERE social_account_id = ? AND company_id = ? AND is_active = 1 AND is_deleted = 0
       LIMIT 1`,
      [socialAccountId, companyId]
    );
    if (rows.length > 0) {
      return { ...rows[0], token: decryptToken(rows[0].token) };
    }
  }

  const [fallbackRows] = await pool.query(
    `SELECT * FROM social_accounts
     WHERE company_id = ? AND platform = ? AND is_active = 1 AND is_deleted = 0
     ORDER BY social_account_id ASC
     LIMIT 1`,
    [companyId, platform]
  );
  if (fallbackRows.length === 0) return null;
  return { ...fallbackRows[0], token: decryptToken(fallbackRows[0].token) };
}

module.exports = {
  listSocialAccounts,
  saveSocialAccount,
  deleteSocialAccount,
  resolveWebhookAccount,
  verifyWebhookChallengeToken,
  getAccountForOutbound,
};
