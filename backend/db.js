const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

// Load .env from the project root
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'online_examination_system',
  port: Number(process.env.DB_PORT || 3306),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

async function testConnection() {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log('MySQL database connected successfully.');
  } finally {
    connection.release();
  }
}

module.exports = { pool, testConnection };
