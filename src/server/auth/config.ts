import { NextAuthOptions } from 'next-auth';
import { eq } from 'drizzle-orm';
/*
  Avoid importing next-auth's EmailProvider at module top-level.
  That provider pulls in `nodemailer` which can cause dev-time bundling
  errors when the env vars are not set. Require it only when needed.
*/
import CredentialsProvider from 'next-auth/providers/credentials';
import { db, pool } from '../db/drizzleClient';
import { users } from '../db/schema';

// NOTE: @auth/drizzle-adapter sometimes causes build-time resolution issues in dev
// where it's not installed or the bundler can't resolve it. To keep local dev simple
// we do not require the adapter here. For production, you can enable the DrizzleAdapter
// and set session.strategy = 'database'.

const hasAdapter = false; // flip to true when adapter is configured and working

const providers: any[] = [];
if (process.env.EMAIL_SERVER && process.env.EMAIL_FROM) {
  try {
    // require dynamically so bundlers don't pull nodemailer when not used
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const EmailProvider = require('next-auth/providers/email').default as any;
    providers.push(
      EmailProvider({
        server: process.env.EMAIL_SERVER,
        from: process.env.EMAIL_FROM,
      })
    );
  } catch (e) {
    // if dynamic require fails (missing package), silently skip in dev
    // consuming code should still work via the credentials provider
    console.warn('EmailProvider not available; skipping email provider', e);
  }
}

// Add a dev credentials provider so local testing doesn't rely on email adapter
if (process.env.NODE_ENV !== 'production') {
  providers.push(
    CredentialsProvider({
      name: 'Dev Login',
      credentials: {
        email: { label: 'Email', type: 'text' },
      },
      async authorize(credentials, req) {
        // In dev, accept any email and upsert user in DB
        const email = (credentials as any)?.email;
        if (!email) return null;
        // upsert user
        try {
          const res = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
          if (res.rows.length > 0) return res.rows[0] as any;
          const insertRes = await pool.query('INSERT INTO users (email, name, created_at) VALUES ($1, $2, NOW()) RETURNING *', [email, '']);
          return insertRes.rows[0] as any;
        } catch (e) {
          return { email } as any;
        }
      },
    })
  );
}

export const authOptions: any = {
  // adapter: undefined for now; enable DrizzleAdapter(db) in production if desired
  providers,
  session: {
    strategy: hasAdapter ? 'database' : 'jwt',
  },
  callbacks: {
    async session({ session, token, user }: any) {
      // Attach token/user info for convenience
      return { ...session, user: user ?? token } as any;
    },
  },
};
