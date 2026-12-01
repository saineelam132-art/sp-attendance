-- =====================================================================
-- Migration 0002 — FILE STORAGE "buckets" (folders in Supabase Storage)
-- Run after 0001_init.sql.
-- =====================================================================

-- Event posters: PUBLIC (anyone can view the image on the website).
-- Only our server (secret key, after checking the user is an admin) uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('event-banners', 'event-banners', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Volunteer participation certificates (Phase 3): PRIVATE.
-- Staff see them through short-lived links made by our server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificates', 'certificates', false, 2097152, array['application/pdf', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;
