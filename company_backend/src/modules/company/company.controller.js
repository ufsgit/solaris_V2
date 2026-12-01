const { getCompanyUrlByCode } = require('./company.service');

/**
 * Looks up an active, non-deleted company URL record by company_code.
 */
async function resolveCompanyUrl(req, res) {
  const rawCode = req.params?.company_code;
  const companyCode = typeof rawCode === 'string' ? rawCode.trim() : '';

  if (!companyCode) {
    return res.status(400).json({
      success: false,
      message: 'company_code is required',
    });
  }

  try {
    const company = await getCompanyUrlByCode(companyCode);

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or inactive company code',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        companyurl_id: company.companyurl_id,
        company_code: company.company_code,
        company_url: company.company_url,
        company_name: company.company_name ?? null,
        company_logo: company.company_logo ?? null,
      },
    });
  } catch (error) {
    console.error('Error resolving company code:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
}

module.exports = { resolveCompanyUrl };
