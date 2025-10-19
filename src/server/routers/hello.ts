import { router, publicProcedure } from "../trpc";

export const helloRouter = router({
  greeting: publicProcedure.query(() => {
    return { message: "Hello from z tRPC!" };
  }),
});
