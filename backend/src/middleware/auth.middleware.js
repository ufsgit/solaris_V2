const jwt = require('jsonwebtoken');

const PUBLIC_API_PREFIXES = [
  '/web/auth',
  '/web/print',
  '/mobile/auth',
  '/shared/app-config',
  '/health',
];

function authMiddleware(req, res, next) {
  if (req.method === 'OPTIONS') {
    return next();
  }

  const reqPath = req.path || '';
  const origUrl = req.originalUrl || '';
  if (
    PUBLIC_API_PREFIXES.some(
      (prefix) => reqPath.startsWith(prefix) || origUrl.startsWith(`/api${prefix}`)
    )
  ) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  try {
    const secret = process.env.JWT_SECRET || 'solaris-secret-key';
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    return next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token.',
    });
  }
}

function requireAdmin(req, res, next) {
  const role = String(req.user?.role || '').toLowerCase();
  const userTypeId = Number(req.user?.userTypeId);
  if (role === 'admin' || userTypeId === 1) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Admin access required.',
  });
}

function requireInboxAccess(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }
  return next();
}

module.exports = authMiddleware;
module.exports.requireAuth = authMiddleware;
module.exports.requireAdmin = requireAdmin;
module.exports.requireInboxAccess = requireInboxAccess;
