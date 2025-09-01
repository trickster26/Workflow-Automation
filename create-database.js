#!/usr/bin/env node

const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.join(__dirname, 'packages', 'backend', '.env') });

async function createDatabase() {
  const config = {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || 'root',
  };

  console.log('🔌 Connecting to MySQL...');
  console.log(`Host: ${config.host}:${config.port}`);
  console.log(`User: ${config.user}`);

  let connection;
  try {
    connection = await mysql.createConnection(config);
    console.log('✅ Connected to MySQL successfully');

    const dbName = process.env.DB_NAME || 'workflow_platform';
    
    // Create database
    await connection.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    console.log(`✅ Database '${dbName}' created successfully`);

    // Verify database exists
    const [rows] = await connection.execute(`SHOW DATABASES LIKE '${dbName}'`);
    if (rows.length > 0) {
      console.log(`✅ Database '${dbName}' verified`);
    } else {
      console.log(`❌ Database '${dbName}' was not created`);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    
    if (error.code === 'ER_ACCESS_DENIED_ERROR') {
      console.error('💡 Please check your MySQL credentials in packages/backend/.env');
      console.error('💡 Make sure MySQL is running and the password is correct');
    } else if (error.code === 'ECONNREFUSED') {
      console.error('💡 MySQL server is not running or not accessible');
      console.error('💡 Please start MySQL server and try again');
    }
    
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

createDatabase();