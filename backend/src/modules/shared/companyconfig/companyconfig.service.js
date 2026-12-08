const { pool } = require('../../../../db');

/**
 * Returns company name and logo path from environment variables.
 * @returns {{ companyName: string, companyLogo: string }}
 */
function getCompanyConfig() {
  return {
    companyName: process.env.COMPANY_NAME || '',
    companyLogo: process.env.COMPANY_LOGO || '',
  };
}

/**
 * Fetches active theme & app configuration from app_config table.
 */
async function getAppConfig() {
  const [results] = await pool.query('CALL appconfig_get()');
  const rows = results[0] || [];
  return rows.length > 0 ? rows[0] : null;
}

module.exports = { getCompanyConfig, getAppConfig };
