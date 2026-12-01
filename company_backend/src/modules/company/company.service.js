const { pool } = require('../../../db');

/**
 * Calls the sp_get_company_url stored procedure to fetch an active, non-deleted company record.
 * @param {string} companyCode
 * @returns {Promise<{companyurl_id: number, company_code: string, company_url: string} | null>}
 */
async function getCompanyUrlByCode(companyCode) {
  const [results] = await pool.query('CALL get_company_url(?)', [companyCode]);
  const rows = results[0] || [];
  return rows.length > 0 ? rows[0] : null;
}

module.exports = { getCompanyUrlByCode };

