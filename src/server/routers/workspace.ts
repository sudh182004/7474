import { router, publicProcedure } from "../trpc";
import { z } from "zod";
import { db } from "../db/drizzleClient";
import { workspaces } from "../db/schema";
import { eq } from "drizzle-orm";

export const workspaceRouter = router({
  getBySlug: publicProcedure.input(z.object({ slug: z.string() })).query(async ({ input }) => {
  const rows = await db.select().from(workspaces).where(eq(workspaces.slug, input.slug));
    return rows[0] ?? null;
  }),
  getCurrent: publicProcedure.query(async (opts: any) => {
    const ctx = opts.ctx as any;
    // read slug from cookie in ctx (we'll add cookie reading in createContext)
    const slug = ctx?.workspaceSlug ?? 'default';
    const rows = await db.select().from(workspaces).where(eq(workspaces.slug, slug));
    return rows[0] ?? null;
  }),
  updateBranding: publicProcedure
    .input(z.object({ logo_url: z.string().url().optional(), primary_color: z.string().optional() }))
    .mutation(async ({ input, ctx }: any) => {
      const slug = ctx?.workspaceSlug;
      if (!slug) throw new Error('Workspace not found in context');
      const rows = await db.select().from(workspaces).where(eq(workspaces.slug, slug));
      const workspace = rows[0];
      if (!workspace) throw new Error('Workspace not found');

      await db.update(workspaces).set({
        logo_url: input.logo_url ?? workspace.logo_url,
        primary_color: input.primary_color ?? workspace.primary_color,
      }).where(eq(workspaces.id, workspace.id));

      const updated = await db.select().from(workspaces).where(eq(workspaces.id, workspace.id));
      return updated[0];
    }),
});
