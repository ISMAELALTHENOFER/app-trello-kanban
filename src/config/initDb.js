require('dotenv').config();
const mysql = require('mysql2/promise');

async function initDb() {
  const initPool = mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    charset: 'UTF8MB4',
    waitForConnections: true,
    connectionLimit: 2,
  });

  const conn = await initPool.getConnection();

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`  ✓ Base de datos "${process.env.DB_NAME}" asegurada`);

    await conn.query(`USE \`${process.env.DB_NAME}\``);

    await conn.query(`CREATE TABLE IF NOT EXISTS cards (
      id VARCHAR(36) PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT,
      task_description TEXT,
      priority ENUM('low','medium','high','critical') DEFAULT 'medium',
      tags JSON DEFAULT ('[]'),
      column_id VARCHAR(20) NOT NULL DEFAULT 'todo',
      \`order\` INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);

    try {
      await conn.query('ALTER TABLE cards DROP COLUMN due_date');
    } catch (_) { /* columna ya eliminada */ }

    console.log('  ✓ Tabla cards');
    console.log('Base de datos lista.');
  } finally {
    conn.release();
    await initPool.end();
  }
}

if (require.main === module) {
  initDb().catch(err => {
    console.error('Error:', err);
    process.exit(1);
  });
}

module.exports = initDb;
