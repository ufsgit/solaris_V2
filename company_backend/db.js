const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'solaris_v2',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  allowPublicKeyRetrieval: true,
});

/**
 * Verifies that the MySQL connection pool can reach the database.
 */
async function connectDB() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log(`MySQL connected: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME || 'solaris_v2'}`);
  } finally {
    connection.release();
  }
}

module.exports = { pool, connectDB };

