import { router, publicProcedure } from "../trpc";
import { z } from "zod";
import { db } from "../db/drizzleClient";
import { video_jobs } from "../db/schema";
import { eq } from "drizzle-orm";

export const jobsRouter = router({
  list: publicProcedure
    .input(z.object({ page: z.number().min(1).optional(), perPage: z.number().min(1).optional() }).optional())
    .query(async ({ input, ctx }: any) => {
      const page = input?.page ?? 1;
      const perPage = input?.perPage ?? 20;
      const slug = ctx?.workspaceSlug;
      if (!slug) return { items: [], total: 0 };

      // find workspace id
      const ws = await db.select().from('workspaces' as any).where(eq('slug' as any, slug));
      const workspaceId = ws[0]?.id;
      if (!workspaceId) return { items: [], total: 0 };

  const rows = await db.select().from(video_jobs).where(eq(video_jobs.workspace_id, workspaceId)).limit(perPage).offset((page - 1) * perPage);
  // sort descending by created_at
  rows.sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  const total = (await db.select().from(video_jobs).where(eq(video_jobs.workspace_id, workspaceId))).length;
      return { items: rows, total };
    }),
});
