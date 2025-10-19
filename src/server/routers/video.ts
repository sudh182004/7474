import { router, publicProcedure } from "../trpc";
import { db } from "@/server/db/drizzleClient";
import { videos } from "@/server/db/schema";
import { z } from "zod";
import cloudinary from "@/server/cloudinary";
import { queue } from "@/server/queue";
import { video_jobs, workspaces } from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { Pool } from "pg";

// 1️⃣ Get upload signature
export const videoRouter = router({
  getUploadSignature: publicProcedure.query(async () => {
    const timestamp = Math.floor(Date.now() / 1000);
    // cloudinary.utils.api_sign_request returns the signature string
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder: "silenceremover" },
      process.env.CLOUDINARY_API_SECRET!
    );

    return {
      signature,
      timestamp,
      apiKey: process.env.CLOUDINARY_API_KEY,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    };
  }),

  // 2️⃣ Save uploaded video record in Postgres
  save: publicProcedure
    .input(
      z.object({
        userEmail: z.string(),
        fileName: z.string(),
        fileUrl: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const video = await db
        .insert(videos)
        .values({
          user_email: input.userEmail,
          file_name: input.fileName,
          file_url: input.fileUrl,
          processed: false,
        })
        .returning();

      return { videoId: video[0].id, fileUrl: input.fileUrl };
    }),

  // 3️⃣ Submit for processing: create job, decrement credits, enqueue
  submitForProcessing: publicProcedure
    .input(
      z.object({
        userEmail: z.string(),
        fileName: z.string(),
        fileUrl: z.string(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // resolve workspace from context (middleware should have set workspaceSlug)
      const slug = ctx.workspaceSlug;
      if (!slug) throw new Error("Workspace not found in context");

      // Use a DB transaction to atomically decrement credits and create the job
      const pool = new Pool({ connectionString: process.env.DATABASE_URL });
      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        // lock workspace row
        const selectRes = await client.query("SELECT id, credits FROM workspaces WHERE slug = $1 FOR UPDATE", [slug]);
        if (selectRes.rowCount === 0) {
          await client.query("ROLLBACK");
          client.release();
          await pool.end();
          throw new Error("Workspace not found");
        }

        const workspaceId = selectRes.rows[0].id as number;
        const credits = Number(selectRes.rows[0].credits ?? 0);
        if (credits < 1) {
          await client.query("ROLLBACK");
          client.release();
          await pool.end();
          throw new Error("Insufficient credits. Please purchase more credits.");
        }

        // decrement credits
        await client.query("UPDATE workspaces SET credits = credits - 1 WHERE id = $1", [workspaceId]);

        // insert job
        const insertRes = await client.query(
          "INSERT INTO video_jobs (workspace_id, user_id, file_url, status, created_at) VALUES ($1, $2, $3, $4, NOW()) RETURNING id",
          [workspaceId, ctx.session?.user?.id ?? null, input.fileUrl, "queued"]
        );

        const jobId = insertRes.rows[0].id as number;

        await client.query("COMMIT");
        client.release();
        await pool.end();

        // enqueue job in BullMQ (outside transaction) with retries
        await queue.add(
          "process-video",
          { jobId, videoId: jobId, filePath: input.fileUrl },
          { attempts: 3, backoff: { type: "exponential", delay: 1000 }, removeOnComplete: true, removeOnFail: false }
        );

        return { jobId };
      } catch (err) {
        try {
          await client.query("ROLLBACK");
        } catch (e) {
          /* ignore */
        }
        client.release();
        await pool.end();
        throw err;
      }
    }),
});
