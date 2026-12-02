const { webLoginUser, mobileLoginUser } = require('./auth.service');

/**
 * POST /api/auth/web_login
 * Validates user credentials for web login.
 */
async function webLogin(req, res) {
  try {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const companyCode =
      typeof req.body?.companyCode === 'string' ? req.body.companyCode.trim() : '';

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.',
      });
    }

    const result = await webLoginUser({ username, password, companyCode });

    if (!result) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username or password.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    console.error('Error during web login:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Login failed due to a server error.',
    });
  }
}

/**
 * POST /api/auth/mobile_login
 * Validates user credentials for mobile app login.
 */
async function mobileLogin(req, res) {
  try {
    const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const companyCode =
      typeof req.body?.companyCode === 'string' ? req.body.companyCode.trim() : '';

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required.',
      });
    }

    const result = await mobileLoginUser({ username, password, companyCode });

    if (!result) {
      return res.status(401).json({
        success: false,
        message: 'Invalid username, password, or mobile login is not enabled.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (error) {
    console.error('Error during mobile login:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Login failed due to a server error.',
    });
  }
}

module.exports = { webLogin, mobileLogin };
