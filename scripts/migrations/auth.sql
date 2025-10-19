-- Minimal tables for NextAuth with Drizzle adapter (may need adapter-specific schema adjustments)

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  name text,
  email text UNIQUE,
  email_verified timestamp,
  image text,
  created_at timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounts (
  id serial PRIMARY KEY,
  user_id integer REFERENCES users(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_account_id text NOT NULL,
  refresh_token text,
  access_token text,
  expires_at integer,
  token_type text,
  scope text,
  id_token text,
  session_state text,
  created_at timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id serial PRIMARY KEY,
  session_token text UNIQUE NOT NULL,
  user_id integer REFERENCES users(id) ON DELETE CASCADE,
  expires timestamp NOT NULL,
  created_at timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification_tokens (
  id serial PRIMARY KEY,
  identifier text NOT NULL,
  token text NOT NULL,
  expires timestamp NOT NULL,
  created_at timestamp DEFAULT now()
);
