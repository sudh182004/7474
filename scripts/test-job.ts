import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { queue } from '@/server/queue';
import { video_jobs, workspaces } from '@/server/db/schema';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

async function main() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);

  // create a workspace if none
  const slug = `test-${Date.now()}`;
  const insertWs = await db.insert(workspaces).values({ name: 'Test WS', slug, credits: 5 }).returning();
  const wsId = insertWs[0].id;

  // create a job
  const insertJob = await db.insert(video_jobs).values({ workspace_id: wsId, user_id: null as any, file_url: 'https://res.cloudinary.com/demo/video/upload/sample.mp4', status: 'queued' }).returning();
  const jobId = insertJob[0].id;

  console.log('Inserted job:', jobId);

  // enqueue
  await queue.add('process-video', { jobId, videoId: jobId, filePath: 'https://res.cloudinary.com/demo/video/upload/sample.mp4' });

  console.log('Job enqueued, waiting for completion...');

  // poll DB until processed/failed
  for (let i = 0; i < 60; i++) {
  const rows = await db.select().from(video_jobs).where(eq(video_jobs.id, jobId));
    const row = rows[0];
    if (row.status === 'processed' || row.status === 'failed') {
      console.log('Final status:', row.status, 'output_url:', row.output_url);
      break;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }

  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
