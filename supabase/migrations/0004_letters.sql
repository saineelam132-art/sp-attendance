-- =====================================================================
-- Migration 0004 — LETTERS: templates, issued letters, signatures
-- Run after 0003_review_rules.sql (Supabase → SQL Editor → paste → Run).
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Who signs: President details + signature images
-- ---------------------------------------------------------------------
alter table public.app_settings
  add column president_name            text not null default '',
  add column president_title           text not null default 'President, ISHRAE Student Chapter',
  add column president_signature_path  text,   -- file in the private "signatures" bucket
  add column faculty_signature_path    text;

alter table public.teams
  add column coordinator_signature_path text;

-- Private bucket for signature images (PNG/JPG, max 1 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('signatures', 'signatures', false, 1048576, array['image/png', 'image/jpeg'])
on conflict (id) do nothing;


-- ---------------------------------------------------------------------
-- 2. LETTER TEMPLATES — the wording admins can edit.
--    event_id NULL = the default for all events.
--    A row with an event_id overrides the default for that one event.
--    {{placeholders}} are filled in when the letter is made.
-- ---------------------------------------------------------------------
create table public.letter_templates (
  id                   uuid primary key default gen_random_uuid(),
  event_id             uuid references public.events (id) on delete cascade,
  kind                 text not null check (kind in ('personal', 'team', 'section')),
  salutation           text not null,
  subject              text not null,
  body                 text not null,     -- blank line = new paragraph
  closing              text not null,     -- e.g. "Thanking you, / Yours faithfully," (the signer's name is added automatically)
  show_president       boolean not null default false,
  show_faculty_advisor boolean not null default false,
  updated_at           timestamptz not null default now()
);
-- One default per kind, and at most one override per event per kind.
create unique index letter_templates_default_idx on public.letter_templates (kind) where event_id is null;
create unique index letter_templates_event_idx   on public.letter_templates (event_id, kind) where event_id is not null;

create trigger letter_templates_updated_at before update on public.letter_templates
  for each row execute function public.set_updated_at();

alter table public.letter_templates enable row level security;
-- Template wording is not secret: the public volunteer form uses it for the live preview.
create policy "public read" on public.letter_templates for select to anon, authenticated using (true);
create policy "admin write" on public.letter_templates for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- Default wording (based on the Faculty Advisor's sample letter).
insert into public.letter_templates (event_id, kind, salutation, subject, body, closing) values
(null, 'personal',
 'RESPECTED SIR/MADAM,',
 'Request for grant of special attendance (On Duty)',
 E'I, {{name}} ({{roll_no}}), a student of {{year}}, Semester {{semester}}, {{section}}, request you to kindly grant me special attendance for the dates given below. I am a member of the {{team_name}} and volunteered for “{{event_name}}” conducted by the ISHRAE Student Chapter. My presence was required for event-related work on these dates.\n\nThe details are provided below for your kind consideration.',
 E'Thanking you,\n\nYours faithfully,'),
(null, 'team',
 'RESPECTED SIR,',
 'Request for grant of special attendance to {{team_name}} volunteers',
 E'I, {{coordinator_name}}, {{coordinator_title}} of the ISHRAE Student Chapter, request you to kindly grant special attendance to the students listed below. They are members of the {{team_name}} and volunteered for the recently conducted “{{event_name}}”. Their support was required for event-related work and coordination on the dates indicated.\n\nThe details of the volunteers are provided below for your kind consideration.',
 E'Thanking you,\n\nYours faithfully,'),
(null, 'section',
 'RESPECTED SIR/MADAM,',
 'Request for grant of special attendance to students of {{section}}',
 E'On behalf of the ISHRAE Student Chapter, I request you to kindly grant special attendance to the following students of {{year}}, {{section}}. They volunteered for “{{event_name}}” conducted by the ISHRAE Student Chapter, and their presence was required for event-related work on the dates indicated.\n\nThe details are provided below for your kind consideration.',
 E'Thanking you,\n\nYours faithfully,');


-- ---------------------------------------------------------------------
-- 3. ISSUED LETTERS — a frozen copy of every letter we issue.
--    The QR code points to /verify/<reference_no>, which reads this table.
--    Re-issuing makes a NEW row and marks the old one as replaced.
-- ---------------------------------------------------------------------
create table public.letters (
  id             uuid primary key default gen_random_uuid(),
  reference_no   text not null unique,                 -- e.g. LTR26-7KQ3PX
  kind           text not null check (kind in ('personal', 'team', 'section')),
  event_id       uuid not null references public.events (id) on delete restrict,
  submission_id  uuid references public.submissions (id) on delete set null,  -- personal letters
  team_id        uuid references public.teams (id) on delete set null,        -- team letters
  branch_id      uuid references public.branches (id) on delete set null,     -- section letters
  year           smallint,
  section        text,
  title          text not null,     -- short description, e.g. "Personal letter — K. Likitha Reddy"
  content        jsonb not null,    -- the whole letter, exactly as issued
  -- What the public verification page may show: names + dates only.
  public_summary jsonb not null,
  is_current     boolean not null default true,
  replaced_by    uuid references public.letters (id) on delete set null,
  issued_by      uuid references public.profiles (id) on delete set null,
  issued_by_name text not null default '',
  issued_at      timestamptz not null default now()
);
create index letters_event_idx on public.letters (event_id, kind) where is_current;
create index letters_submission_idx on public.letters (submission_id) where is_current;

alter table public.letters enable row level security;
revoke all on public.letters from anon;
create policy "staff read"   on public.letters for select to authenticated using (public.can_view_event(event_id));
create policy "admin write"  on public.letters for all    to authenticated using (public.is_admin()) with check (public.is_admin());
-- (The public verification page and volunteers' downloads go through our
--  server, which only shows public_summary or checks roll no + reference.)
