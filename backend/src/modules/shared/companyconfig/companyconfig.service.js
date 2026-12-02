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

module.exports = { getCompanyConfig };
