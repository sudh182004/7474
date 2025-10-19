require('dotenv').config();
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const res = await pool.query('SELECT id, name, slug, credits FROM workspaces ORDER BY id');
    console.log('workspaces rows:', res.rows);
  } catch (e) {
    console.error('error querying workspaces', e);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
