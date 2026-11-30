const fs = require('node:fs');
const path = require('node:path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const env = require('../config/env');

async function initializeDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const seedPath = path.join(__dirname, 'seed.sql');

  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  const seedSql = fs.readFileSync(seedPath, 'utf8');

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    timezone: 'Z',
      ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
  });

  try {
    console.log(`[DB Init] Applying schema from ${schemaPath}...`);
    await connection.query(schemaSql);
    console.log(`[DB Init] Schema applied successfully.`);

    console.log(`[DB Init] Applying seed data from ${seedPath}...`);
    await connection.query(seedSql);
    console.log(`[DB Init] Sample categories, food items, quizzes, questions, and activities seeded.`);

    // Optional dev/college-demo admin seeding when explicitly configured via env vars
    const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD;
    const adminName = process.env.SEED_ADMIN_NAME?.trim() || 'NutriQuest Admin';

    if (adminEmail && adminPassword) {
      const [existing] = await connection.query(
        `SELECT id FROM \`${env.db.name}\`.users WHERE email = ? LIMIT 1`,
        [adminEmail],
      );
      if (existing.length === 0) {
        const hash = await bcrypt.hash(adminPassword, 10);
        await connection.query(
          `INSERT INTO \`${env.db.name}\`.users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`,
          [adminName, adminEmail, hash],
        );
        console.log(`[DB Init] Seeded admin account for ${adminEmail}.`);
      } else {
        console.log(`[DB Init] Admin account ${adminEmail} already exists.`);
      }
    }
  } finally {
    await connection.end();
  }
}

initializeDatabase()
  .then(() => {
    console.log('[DB Init] Database initialization completed.');
    process.exit(0);
  })
  .catch((error) => {
    console.error('[DB Init] Failed to initialize database:', error.message);
    process.exit(1);
  });
