import {
  pgTable,
  serial,
  text,
  boolean,
  timestamp,
  integer,
} from "drizzle-orm/pg-core";

// Videos uploaded / processed
export const videos = pgTable("videos", {
  id: serial("id").primaryKey(),
  user_email: text("user_email"),
  file_name: text("file_name"),
  file_url: text("file_url"),
  processed: boolean("processed").default(false),
  created_at: timestamp("created_at").defaultNow(),
});

// Users (minimal)
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email"),
  name: text("name"),
  created_at: timestamp("created_at").defaultNow(),
});

// Multi-tenant workspace
export const workspaces = pgTable("workspaces", {
  id: serial("id").primaryKey(),
  name: text("name"),
  slug: text("slug"), // short identifier
  logo_url: text("logo_url").default(""),
  primary_color: text("primary_color").default("#2563eb"),
  custom_domain: text("custom_domain").default(""),
  credits: integer("credits").default(1),
  created_at: timestamp("created_at").defaultNow(),
});

// Memberships linking users to workspaces
export const memberships = pgTable("memberships", {
  id: serial("id").primaryKey(),
  user_id: integer("user_id"),
  workspace_id: integer("workspace_id"),
  role: text("role").default("member"),
  created_at: timestamp("created_at").defaultNow(),
});

// Video jobs queued/processed through BullMQ
export const video_jobs = pgTable("video_jobs", {
  id: serial("id").primaryKey(),
  workspace_id: integer("workspace_id"),
  user_id: integer("user_id"),
  file_url: text("file_url"),
  status: text("status").default("queued"),
  processed: boolean("processed").default(false),
  output_url: text("output_url").default("") ,
  created_at: timestamp("created_at").defaultNow(),
  processed_at: timestamp("processed_at"),
});

// Payments / billing records
export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  workspace_id: integer("workspace_id"),
  stripe_session_id: text("stripe_session_id"),
  amount_cents: integer("amount_cents"),
  created_at: timestamp("created_at").defaultNow(),
});
