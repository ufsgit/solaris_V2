const { loginUser } = require('./auth.service');

/**
 * POST /api/auth/login
 * Validates user credentials against the solarisv2 database.
 */
async function login(req, res) {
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

    const result = await loginUser({ username, password, companyCode });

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
    console.error('Error during login:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Login failed due to a server error.',
    });
  }
}

module.exports = { login };
