import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { workspaces } from '../src/server/db/schema';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);

  await db.insert(workspaces).values({
    name: 'Default',
    slug: 'default',
    logo_url: '',
    primary_color: '#2563eb',
    custom_domain: '',
    credits: 1,
  });

  console.log('Seeded default workspace');
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
