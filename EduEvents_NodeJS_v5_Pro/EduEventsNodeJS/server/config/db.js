// server/config/db.js
// MySQL connection pool using mysql2/promise

const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:            process.env.DB_HOST     || 'localhost',
  port:            parseInt(process.env.DB_PORT) || 3306,
  user:            process.env.DB_USER     || 'root',
  password:        process.env.DB_PASS     || '',
  database:        process.env.DB_NAME     || 'eduevents',
  waitForConnections: true,
  connectionLimit: 15,
  queueLimit:      0,
  timezone:        '+05:30',
  charset:         'utf8mb4'
});

// Test connection on startup
pool.getConnection()
  .then(conn => {
    console.log('✅ MySQL connected:', process.env.DB_NAME);
    conn.release();
  })
  .catch(err => {
    console.error('❌ MySQL connection error:', err.message);
    process.exit(1);
  });
// Auto-create tables if they don't exist
const fs = require('fs');
const path = require('path');

pool.getConnection().then(async conn => {
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, '../../database/database.sql'), 'utf8'
    );
    const statements = sql.split(';').filter(s => s.trim());
    for (const statement of statements) {
      if (statement.trim()) await conn.query(statement);
    }
    console.log('✅ Database initialized');
  } catch (err) {
    console.log('ℹ️ DB already initialized');
  } finally {
    conn.release();
  }
});

module.exports = pool;
