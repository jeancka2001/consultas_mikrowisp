const mysql = require("mysql2/promise");

require("dotenv").config();

function parseBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  return ["1", "true", "yes", "on"].includes(String(value).toLowerCase());
}

function getDatabaseConfig() {
  const enableSsl = parseBoolean(process.env.DB_SSL, false);
  const rejectUnauthorized = parseBoolean(process.env.DB_SSL_REJECT_UNAUTHORIZED, true);

  return {
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS || "",
    database: process.env.DB_NAME || "",
    connectTimeout: Number(process.env.DB_CONNECT_TIMEOUT || 10000),
    waitForConnections: true,
    connectionLimit: Number(process.env.DB_CONNECTION_LIMIT || 10),
    queueLimit: 0,
    ssl: enableSsl
      ? {
          rejectUnauthorized
        }
      : undefined
  };
}

const pool = mysql.createPool(getDatabaseConfig());

async function testConnection() {
  const connection = await pool.getConnection();

  try {
    const [rows] = await connection.query("SELECT DATABASE() AS databaseName, NOW() AS serverTime");
    return rows[0] || null;
  } finally {
    connection.release();
  }
}

module.exports = {
  pool,
  testConnection,
  getDatabaseConfig
};
