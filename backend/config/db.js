const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.name,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  timezone: 'Z',
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});

/**
 * Verifies database reachability without throwing on startup.
 * @returns {Promise<{ connected: boolean, error?: string }>}
 */
async function testConnection() {
  try {
    await pool.query('SELECT 1');
    return { connected: true };
  } catch (error) {
    return {
      connected: false,
      error: error instanceof Error ? error.message : 'Unknown database connection error',
    };
  }
}

module.exports = {
  pool,
  testConnection,
};
