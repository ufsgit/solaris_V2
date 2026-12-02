const { pool } = require('../../../db');

/**
 * Fetches active, non-deleted company branding (name and logo) by company_code.
 * @param {string} companyCode
 * @returns {Promise<{company_name: string, company_code: string, logo: string | null} | null>}
 */
async function getCompanyBrandingByCode(companyCode) {
  const [rows] = await pool.query(
    'SELECT company_name, company_code, logo FROM companies WHERE company_code = ? AND is_active = 1 AND is_deleted = 0 LIMIT 1',
    [companyCode]
  );
  return rows.length > 0 ? rows[0] : null;
}

module.exports = { getCompanyBrandingByCode };

