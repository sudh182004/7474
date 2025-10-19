import { helloRouter } from "./routers/hello";
import { videoRouter } from "./routers/video";
import { workspaceRouter } from "./routers/workspace";
import { jobsRouter } from "./routers/jobs";
import { router as createRouter } from "./trpc";

export const appRouter = createRouter({
  hello: helloRouter,
  video: videoRouter,
  workspace: workspaceRouter,
  jobs: jobsRouter,
});

export type AppRouter = typeof appRouter;
