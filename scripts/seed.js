require('dotenv').config();
const { Pool } = require('pg');

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query("INSERT INTO workspaces (name, slug, logo_url, primary_color, custom_domain, credits) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (slug) DO NOTHING", ['Default','default','', '#2563eb', '', 1]);
    console.log('Seeded default workspace (if not existing)');
  } catch (e) {
    console.error('seed error', e);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
