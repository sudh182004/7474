"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.payments = exports.video_jobs = exports.memberships = exports.workspaces = exports.users = exports.videos = void 0;
var pg_core_1 = require("drizzle-orm/pg-core");
// Videos uploaded / processed
exports.videos = (0, pg_core_1.pgTable)("videos", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    user_email: (0, pg_core_1.text)("user_email"),
    file_name: (0, pg_core_1.text)("file_name"),
    file_url: (0, pg_core_1.text)("file_url"),
    processed: (0, pg_core_1.boolean)("processed").default(false),
    created_at: (0, pg_core_1.timestamp)("created_at").defaultNow(),
});
// Users (minimal)
exports.users = (0, pg_core_1.pgTable)("users", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    email: (0, pg_core_1.text)("email"),
    name: (0, pg_core_1.text)("name"),
    created_at: (0, pg_core_1.timestamp)("created_at").defaultNow(),
});
// Multi-tenant workspace
exports.workspaces = (0, pg_core_1.pgTable)("workspaces", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    name: (0, pg_core_1.text)("name"),
    slug: (0, pg_core_1.text)("slug"), // short identifier
    logo_url: (0, pg_core_1.text)("logo_url").default(""),
    primary_color: (0, pg_core_1.text)("primary_color").default("#2563eb"),
    custom_domain: (0, pg_core_1.text)("custom_domain").default(""),
    credits: (0, pg_core_1.integer)("credits").default(1),
    created_at: (0, pg_core_1.timestamp)("created_at").defaultNow(),
});
// Memberships linking users to workspaces
exports.memberships = (0, pg_core_1.pgTable)("memberships", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    user_id: (0, pg_core_1.integer)("user_id"),
    workspace_id: (0, pg_core_1.integer)("workspace_id"),
    role: (0, pg_core_1.text)("role").default("member"),
    created_at: (0, pg_core_1.timestamp)("created_at").defaultNow(),
});
// Video jobs queued/processed through BullMQ
exports.video_jobs = (0, pg_core_1.pgTable)("video_jobs", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    workspace_id: (0, pg_core_1.integer)("workspace_id"),
    user_id: (0, pg_core_1.integer)("user_id"),
    file_url: (0, pg_core_1.text)("file_url"),
    status: (0, pg_core_1.text)("status").default("queued"),
    processed: (0, pg_core_1.boolean)("processed").default(false),
    output_url: (0, pg_core_1.text)("output_url").default(""),
    created_at: (0, pg_core_1.timestamp)("created_at").defaultNow(),
    processed_at: (0, pg_core_1.timestamp)("processed_at"),
});
// Payments / billing records
exports.payments = (0, pg_core_1.pgTable)("payments", {
    id: (0, pg_core_1.serial)("id").primaryKey(),
    workspace_id: (0, pg_core_1.integer)("workspace_id"),
    stripe_session_id: (0, pg_core_1.text)("stripe_session_id"),
    amount_cents: (0, pg_core_1.integer)("amount_cents"),
    created_at: (0, pg_core_1.timestamp)("created_at").defaultNow(),
});
