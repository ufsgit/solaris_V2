const { Server } = require('socket.io');
const { verifyToken } = require('../modules/shared/auth/auth.service');

let ioInstance = null;

function getAllowedOrigins() {
  const raw = process.env.FRONTEND_URL || 'http://localhost:4200';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

/**
 * Attaches Socket.IO to the HTTP server with JWT auth and company_id room isolation.
 */
function initSocket(httpServer) {
  const allowedOrigins = getAllowedOrigins();

  ioInstance = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Socket origin not allowed by CORS'));
      },
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || '';
      const headerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const token = socket.handshake.auth?.token || socket.handshake.query?.token || headerToken;

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = verifyToken(token);
      if (!decoded || !decoded.companyId) {
        return next(new Error('Invalid or expired authentication token'));
      }

      socket.user = {
        userId: decoded.userId || decoded.sub,
        username: decoded.username,
        companyId: Number(decoded.companyId),
        role: decoded.role || 'agent',
      };

      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const companyRoom = getCompanyRoom(socket.user.companyId);
    socket.join(companyRoom);

    socket.on('disconnect', () => {
      // Room cleanup is handled automatically by Socket.IO
    });
  });

  return ioInstance;
}

function getCompanyRoom(companyId) {
  return `company_${companyId}`;
}

function getIO() {
  return ioInstance;
}

function emitNewMessage(companyId, payload) {
  if (!ioInstance || !companyId) return;
  ioInstance.to(getCompanyRoom(companyId)).emit('message:new', payload);
}

function emitConversationUpdated(companyId, payload) {
  if (!ioInstance || !companyId) return;
  ioInstance.to(getCompanyRoom(companyId)).emit('conversation:updated', payload);
}

function emitLeadCreated(companyId, payload) {
  if (!ioInstance || !companyId) return;
  ioInstance.to(getCompanyRoom(companyId)).emit('lead:created', payload);
}

async function closeSocket() {
  if (!ioInstance) return;
  await new Promise((resolve) => {
    ioInstance.close(() => resolve());
  });
  ioInstance = null;
}

module.exports = {
  initSocket,
  getIO,
  getCompanyRoom,
  emitNewMessage,
  emitConversationUpdated,
  emitLeadCreated,
  closeSocket,
};
