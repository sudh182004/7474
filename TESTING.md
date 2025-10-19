Testing the video processing end-to-end

Prereqs:
- PostgreSQL running and reachable via DATABASE_URL
- Redis running and reachable via REDIS_URL
- Cloudinary account and credentials set in env
- ffmpeg installed and on PATH for the worker

1) Start the worker (separate terminal)

In PowerShell or cmd (Windows):

```powershell
set DATABASE_URL=postgres://user:pass@localhost:5432/db
set REDIS_URL=redis://localhost:6379
set CLOUDINARY_CLOUD_NAME=...
set CLOUDINARY_API_KEY=...
set CLOUDINARY_API_SECRET=...
npm run worker
```

2) Run the test harness (another terminal)

```powershell
set DATABASE_URL=postgres://user:pass@localhost:5432/db
set REDIS_URL=redis://localhost:6379
set CLOUDINARY_CLOUD_NAME=...
set CLOUDINARY_API_KEY=...
set CLOUDINARY_API_SECRET=...
npm run test-job
```

What it does:
- inserts a test workspace and a queued job
- enqueues the job to BullMQ
- waits (polls) for the job to finish and prints the final status and output URL

Notes:
- The worker downloads the video from the provided URL to a temp file, runs ffmpeg to remove silences, uploads the processed file back to Cloudinary, and updates the DB record.
- If ffmpeg or Cloudinary upload fails, the job status will be set to `failed`. BullMQ will retry up to 3 times by default.
- For local testing you can use a small sample video to speed up processing.

Optional: start Postgres + Redis with Docker Compose

1. Copy `.env.example` to `.env` and edit values if needed.

2. Start the services:

```bash
docker-compose up -d
```

This exposes Postgres on 5432 and Redis on 6379. pgAdmin is available on http://localhost:8080 (default credentials in `.env.example`).

Then run the worker and test harness as shown above.
