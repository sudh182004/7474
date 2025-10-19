import { router, publicProcedure } from "../trpc";
import { z } from "zod";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', { apiVersion: '2022-11-15' });

export const billingRouter = router({
  createCheckoutSession: publicProcedure
    .input(z.object({ workspaceId: z.number() }))
    .mutation(async ({ input }) => {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        line_items: [{ price: process.env.STRIPE_PRICE_ID ?? '', quantity: 1 }],
        success_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing/success`,
        cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/billing/cancel`,
        metadata: { workspaceId: String(input.workspaceId) },
      });

      return { url: session.url };
    }),
});
