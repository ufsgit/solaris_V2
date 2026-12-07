const { verifyToken } = require('../modules/shared/auth/auth.service');

const ADMIN_ROLES = new Set(['superadmin', 'admin']);

function isAdminRole(role) {
  return ADMIN_ROLES.has(String(role || '').toLowerCase());
}

/**
 * Verifies Bearer JWT token and attaches tenant-scoped user identity to req.user.
 */
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is required.',
    });
  }

  try {
    const decoded = verifyToken(token);
    const userId = Number(decoded?.userId ?? decoded?.sub);
    const companyId = Number(decoded?.companyId);

    if (!userId || !companyId) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authentication token payload.',
      });
    }

    req.user = {
      userId,
      username: decoded.username || '',
      companyId,
      companyCode: decoded.companyCode || '',
      role: String(decoded.role || 'agent').toLowerCase(),
      userTypeId: decoded.userTypeId ? Number(decoded.userTypeId) : null,
    };

    return next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid authentication token.',
    });
  }
}

/**
 * Allows only requests whose normalized role is in allowedRoles.
 */
function requireRole(...allowedRoles) {
  const normalized = new Set(allowedRoles.map((r) => String(r).toLowerCase()));
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }
    if (!normalized.has(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to access this resource.',
      });
    }
    return next();
  };
}

const requireAdmin = requireRole('superadmin', 'admin');
const requireInboxAccess = requireRole('superadmin', 'admin', 'agent', 'staff');

module.exports = {
  requireAuth,
  requireRole,
  requireAdmin,
  requireInboxAccess,
  isAdminRole,
};
