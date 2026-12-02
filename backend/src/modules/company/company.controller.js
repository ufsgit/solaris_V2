/**
 * Public endpoint to return company name and logo from environment config for the login screen.
 */
async function getCompanyBranding(req, res) {
  const rawCode = req.params?.company_code;
  const companyCode = typeof rawCode === 'string' ? rawCode.trim() : '';

  if (!companyCode) {
    return res.status(400).json({
      success: false,
      message: 'company_code is required',
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      company_code: companyCode,
      company_name: process.env.COMPANY_NAME || 'Company Workspace',
      company_logo: process.env.COMPANY_LOGO || null,
    },
  });
}

module.exports = { getCompanyBranding };

