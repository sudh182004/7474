import * as trpcNext from "@trpc/server/adapters/next";
import { appRouter } from "@/server/router";
import { createContext } from "@/server/trpc";

export const config = {
  api: {
    bodyParser: {
      sizeLimit: "300mb", // allow large video uploads
    },
  },
};

export default trpcNext.createNextApiHandler({
  router: appRouter,
  createContext,
  onError({ error }) {
    console.error("tRPC error:", error);
  },
});
