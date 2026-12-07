const { pool } = require('../../db');

/**
 * Calls a MySQL stored procedure and normalizes mysql2's nested result sets.
 * @param {string} spName
 * @param {any[]} params
 * @returns {Promise<{ sets: any[][], rows: any[], firstRow: any | null }>}
 */
async function callSp(spName, params = []) {
  const placeholders = params.map(() => '?').join(', ');
  const sql = `CALL \`${spName}\`(${placeholders})`;
  const [raw] = await pool.query(sql, params);

  const sets = Array.isArray(raw)
    ? raw.filter((item) => Array.isArray(item))
    : [];
  const rows = sets[0] || [];
  const firstRow = rows.length > 0 ? rows[0] : null;

  return { sets, rows, firstRow };
}

/**
 * Safely parses a MySQL JSON column that may arrive as a string or object.
 */
function parseJsonField(value, fallback = null) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

/**
 * Runs a callback inside a MySQL transaction on a dedicated pooled connection.
 * @template T
 * @param {(conn: import('mysql2/promise').PoolConnection) => Promise<T>} work
 * @returns {Promise<T>}
 */
async function withTransaction(work) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      // ignore rollback error
    }
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  callSp,
  parseJsonField,
  withTransaction,
};
