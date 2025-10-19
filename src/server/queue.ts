import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import ffmpeg from "fluent-ffmpeg";
import fs from "fs";
import path from "path";
import os from "os";
import https from "https";
import { db, pool } from "./db/drizzleClient";
import { videos, video_jobs } from "./db/schema";
import { eq } from "drizzle-orm";
import cloudinary from "./cloudinary";
import { pipeline } from "stream/promises";

const connection = new IORedis(process.env.REDIS_URL!, { maxRetriesPerRequest: null });

export const queue = new Queue("video-queue", { connection });

export const worker = new Worker(
  "video-queue",
  async (job) => {
    const { videoId, filePath } = job.data;

    // Atomically claim the job: only proceed if status was 'queued'
    const client = await pool.connect();
    const claimRes = await client.query("UPDATE video_jobs SET status = $1 WHERE id = $2 AND status = $3 RETURNING id", ["processing", videoId, "queued"]);
    client.release();
    if (claimRes.rowCount === 0) {
      // Job was already claimed or not in queued state — skip
      console.log(`Job ${videoId} already claimed or not queued. Skipping.`);
      return;
    }

    // filePath is expected to be a remote URL (Cloudinary). Download it to a temp file.
    const tmpDir = os.tmpdir();
    const inPath = path.join(tmpDir, `in-${videoId}-${Date.now()}` + path.extname(filePath));
    const outPath = path.join(tmpDir, `out-${videoId}-${Date.now()}` + path.extname(filePath));

    // download remote file
    await new Promise<void>((resolve, reject) => {
      const req = https.get(filePath, (res) => {
        if (res.statusCode && res.statusCode >= 400) {
          return reject(new Error(`Failed to download file: ${res.statusCode}`));
        }
        const fileStream = fs.createWriteStream(inPath);
        res.pipe(fileStream);
        fileStream.on("finish", () => fileStream.close(() => resolve()));
        fileStream.on("error", (err) => reject(err));
      });
      req.on("error", (err) => reject(err));
    });

    // Remove silences using FFmpeg
    await new Promise<void>((resolve, reject) => {
      ffmpeg(inPath)
        .outputOptions([
          '-af silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.5:stop_periods=-1:stop_threshold=-50dB:stop_silence=0.5'
        ])
        .save(outPath)
        .on("end", () => resolve())
        .on("error", (err: Error) => reject(err));
    });

    // upload processed file back to Cloudinary
    let uploadResult: any = null;
    try {
      uploadResult = await new Promise<any>((resolve, reject) => {
        cloudinary.uploader.upload(outPath, { resource_type: "video", folder: "silenceremover/processed" }, (err: any, result: any) => {
          if (err) return reject(err);
          resolve(result);
        });
      });
    } catch (err) {
      console.error("Cloudinary upload failed:", err);
      // still mark job as failed
      await db.update(video_jobs).set({ status: "failed" }).where(eq(video_jobs.id, videoId));
      // cleanup
      try { fs.unlinkSync(inPath); } catch(e) {}
      try { fs.unlinkSync(outPath); } catch(e) {}
      throw err;
    }

    const finalUrl = uploadResult?.secure_url ?? outPath;

    // Update DB: mark job processed and set output URL
    await db.update(video_jobs)
      .set({ processed: true, output_url: finalUrl, status: "processed", processed_at: new Date() })
      .where(eq(video_jobs.id, videoId));

    // done
    return;

    // cleanup temp files
    try { fs.unlinkSync(inPath); } catch(e) {}
    try { fs.unlinkSync(outPath); } catch(e) {}

    console.log("Processed video job:", videoId);
  },
  { connection }
);
