import type { NextApiRequest, NextApiResponse } from 'next';
import Stripe from 'stripe';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { payments, workspaces } from '@/server/db/schema';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

export const config = {
  api: { bodyParser: false },
};

const webhookHandler = async (req: NextApiRequest, res: NextApiResponse) => {
  const buf = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', (err) => reject(err));
  });

  const sig = req.headers['stripe-signature'] as string | undefined;
  if (!sig) return res.status(400).send('Missing signature');

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(buf, sig, process.env.STRIPE_WEBHOOK_SECRET || '');
  } catch (err) {
    console.error('Webhook signature verification failed.', err);
    return res.status(400).send(`Webhook Error`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const workspaceId = Number(session.metadata?.workspaceId || 0);

    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const db = drizzle(pool);
    const { eq } = await import('drizzle-orm');

    // record payment
    await db.insert(payments).values({
      workspace_id: workspaceId,
      stripe_session_id: session.id,
      amount_cents: Number(session.amount_total ?? 0),
    });

    // increment credits: read current credits, then update
    const row = await db.select().from(workspaces).where(eq(workspaces.id, workspaceId));
    const current = row[0]?.credits ?? 0;
    await db.update(workspaces).set({ credits: current + 100 }).where(eq(workspaces.id, workspaceId));

    await pool.end();
  }

  res.json({ received: true });
};

export default webhookHandler;
