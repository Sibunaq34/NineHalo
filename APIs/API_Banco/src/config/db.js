import 'dotenv/config';
import mysql from 'mysql2/promise';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || 'focused-easley.138-59-135-33.plesk.page',
  user: process.env.DB_USER || 'Sibuna2',
  password: process.env.DB_PASSWORD || 'Sibu1234.',
  database: process.env.DB_NAME || 'banco',
  waitForConnections: true,
  connectionLimit: 10,
});
