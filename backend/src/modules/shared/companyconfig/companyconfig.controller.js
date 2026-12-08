const { getCompanyConfig, getAppConfig } = require('./companyconfig.service');

/**
 * GET /api/shared/companyconfig
 * Returns company name and logo from backend environment configuration.
 */
function fetchCompanyConfig(req, res) {
  try {
    const config = getCompanyConfig();
    return res.status(200).json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error('Error fetching company config:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch company config.',
    });
  }
}

/**
 * GET /api/shared/companyconfig/app-config
 * Returns active theme & app configuration from app_config table.
 */
async function fetchAppConfig(req, res) {
  try {
    const config = await getAppConfig();
    return res.status(200).json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error('Error fetching app config:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch app config.',
    });
  }
}

module.exports = { fetchCompanyConfig, fetchAppConfig };
