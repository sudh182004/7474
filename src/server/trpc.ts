import { initTRPC } from "@trpc/server";
import superjson from "superjson";
import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth/config";

const t = initTRPC.context<{
  session?: any;
  user?: any;
  workspace?: any;
  workspaceSlug?: string | undefined;
}>().create({
  transformer: superjson,
});

export const createContext = async ({ req, res }: { req: any; res: any }) => {
  const session = await getServerSession(req, res, authOptions as any).catch(() => undefined);
  // read workspace slug from cookie set by middleware
  const workspaceSlug = req.cookies?.workspace_slug ?? req.cookies?.get?.('workspace_slug')?.value ?? undefined;
  return { session, user: session?.user ?? null, workspace: null, workspaceSlug };
};

export const router = t.router;
export const publicProcedure = t.procedure;
