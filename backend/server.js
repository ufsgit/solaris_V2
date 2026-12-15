require('dotenv').config();

const http = require('http');
const app = require('./src/app');
const { connectDB, pool } = require('./db');
const { initSocket, closeSocket } = require('./src/config/socket');
const {
  startFacebookSyncPolling,
  stopFacebookSyncPolling,
} = require('./src/modules/web/lead-chatbot/lead-chatbot.service');

const PORT = Number(process.env.PORT) || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

let server;

async function startServer() {
  try {
    await connectDB();

    server = http.createServer(app);
    initSocket(server);

    server.listen(PORT, () => {
      console.log(`Server running in ${NODE_ENV} mode on port ${PORT}`);
      console.log(`Swagger docs available at http://localhost:${PORT}/api-docs`);
      console.log(`Socket.IO attached on port ${PORT}`);
      startFacebookSyncPolling(2000);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

let isShuttingDown = false;

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`${signal} received. Shutting down gracefully...`);

  try {
    stopFacebookSyncPolling();
    await closeSocket();
    if (server) {
      await new Promise((resolve) => server.close(() => resolve()));
    }
    await pool.end();
    process.exit(0);
  } catch (err) {
    console.error('Error during shutdown:', err.message);
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
