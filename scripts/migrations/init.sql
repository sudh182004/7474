-- initial schema for silence remover

CREATE TABLE IF NOT EXISTS workspaces (
  id serial PRIMARY KEY,
  name text,
  slug text UNIQUE,
  logo_url text DEFAULT '',
  primary_color text DEFAULT '#2563eb',
  custom_domain text DEFAULT '',
  credits integer DEFAULT 1,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  email text,
  name text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS videos (
  id serial PRIMARY KEY,
  user_email text,
  file_name text,
  file_url text,
  processed boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS memberships (
  id serial PRIMARY KEY,
  user_id integer,
  workspace_id integer,
  role text DEFAULT 'member',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS video_jobs (
  id serial PRIMARY KEY,
  workspace_id integer,
  user_id integer,
  file_url text,
  status text DEFAULT 'queued',
  processed boolean DEFAULT false,
  output_url text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  processed_at timestamptz
);

CREATE TABLE IF NOT EXISTS payments (
  id serial PRIMARY KEY,
  workspace_id integer,
  stripe_session_id text,
  amount_cents integer,
  created_at timestamptz DEFAULT now()
);
