const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'db',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'rootpassword',
  database: process.env.DB_NAME || 'rproduct_db',
  charset: 'utf8mb4',
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;
