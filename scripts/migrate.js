// load .env for local dev
try {
  require('dotenv').config();
} catch (e) {}

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'migrations', 'init.sql'), 'utf8');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    console.log('Connecting using DATABASE_URL=', process.env.DATABASE_URL);
    await pool.query(sql);
    console.log('Migrations applied');
  } catch (e) {
    console.error('Migration error', e);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
