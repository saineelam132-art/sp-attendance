-- =====================================================================
-- ISHRAE GVPCE Volunteer Portal — database schema (migration 0001)
-- =====================================================================
-- HOW TO RUN: Supabase dashboard → SQL Editor → New query → paste this
-- whole file → Run. (Then run supabase/seed.sql the same way.)
--
-- WHAT IS RLS? "Row Level Security" = rules inside the database that
-- decide who may read or change each row. Even if someone gets our public
-- key, the database itself refuses to show private data.
--
--   Public visitors (anon)  → can read events, teams, sessions, branches,
--                             sections, settings. NEVER submissions.
--   Coordinators            → submissions of events they are assigned to.
--   Faculty                 → read-only view of all submissions.
--   Admins                  → everything.
--   Volunteers don't log in: their submissions go through our server
--   (Phase 3), which uses the secret key.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. STAFF PROFILES (one row per staff login)
-- ---------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null,
  -- null = no access yet. An admin must give a role.
  role        text check (role in ('admin', 'coordinator', 'faculty')),
  -- Shown on letters, e.g. "Joint Digital Media Coordinator"
  title       text not null default '',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- When a login is created in Supabase Auth, automatically create its profile.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- 2. HELPER FUNCTIONS used by the security rules
--    ("security definer" lets them read profiles without hitting RLS)
-- ---------------------------------------------------------------------
create function public.my_role()
returns text
language sql stable
security definer set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() and is_active
$$;

create function public.is_admin()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select coalesce(public.my_role() = 'admin', false)
$$;

create function public.is_staff()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select public.my_role() is not null
$$;


-- Keeps "updated_at" columns up to date automatically.
create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- ---------------------------------------------------------------------
-- 3. BRANCHES (departments) and their HOD
-- ---------------------------------------------------------------------
create table public.branches (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,          -- "MECH" (printed on letters)
  name        text not null,                 -- "Mechanical Engineering"
  hod_name    text not null default '',      -- "Dr. B. Govinda Rao"
  sort_order  int  not null default 0,
  is_active   boolean not null default true
);


-- ---------------------------------------------------------------------
-- 4. CLASS SECTIONS: Branch + Year + Section → Faculty Advisor
--    This list also feeds the Section dropdown on the volunteer form.
-- ---------------------------------------------------------------------
create table public.class_sections (
  id                    uuid primary key default gen_random_uuid(),
  branch_id             uuid not null references public.branches (id) on delete cascade,
  year                  smallint not null check (year between 1 and 4),
  section               text not null,       -- "1", "2" (printed as "MECH 1")
  faculty_advisor_name  text not null default '',
  unique (branch_id, year, section)
);


-- ---------------------------------------------------------------------
-- 5. APP SETTINGS (exactly one row)
-- ---------------------------------------------------------------------
create table public.app_settings (
  id                              smallint primary key default 1 check (id = 1),
  -- The ISHRAE chapter's own Faculty Advisor (team letters go TO this person)
  chapter_faculty_advisor_name    text not null default '',
  chapter_faculty_advisor_title   text not null default 'Faculty Advisor, ISHRAE Student Chapter',
  -- Team letters are CC'd to this branch's HOD (Mechanical by default)
  team_letter_cc_branch_id        uuid references public.branches (id) on delete set null,
  -- Roll number check (a "regular expression"). Admins can change it.
  roll_no_pattern                 text not null default '^[A-Z0-9]{10,12}$',
  roll_no_hint                    text not null default '10–12 letters/digits, e.g. 323103210001',
  updated_at                      timestamptz not null default now()
);

create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 6. EVENTS
-- ---------------------------------------------------------------------
create table public.events (
  id                    uuid primary key default gen_random_uuid(),
  slug                  text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name                  text not null,
  short_description     text not null default '',
  description           text not null default '',
  venue                 text not null default '',
  banner_url            text,
  start_date            date not null,
  end_date              date not null,
  -- Volunteers also work on prep days: dates are checked against THIS range.
  work_period_start     date not null,
  work_period_end       date not null,
  status                text not null default 'upcoming'
                        check (status in ('upcoming', 'ongoing', 'completed', 'closed')),
  submission_opens_at   timestamptz not null,
  submission_closes_at  timestamptz not null,
  show_volunteer_wall   boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  check (end_date >= start_date),
  check (work_period_end >= work_period_start),
  check (submission_closes_at > submission_opens_at)
);

create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();


-- Teams inside an event. The coordinator name/title is used as the
-- "FROM" on that team's letter.
create table public.teams (
  id                 uuid primary key default gen_random_uuid(),
  event_id           uuid not null references public.events (id) on delete cascade,
  name               text not null,
  coordinator_name   text not null default '',
  coordinator_title  text not null default '',
  sort_order         int not null default 0
);
create index teams_event_idx on public.teams (event_id);


-- Session presets for an event (Morning / Afternoon / Full Day / Custom).
create table public.session_presets (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  label       text not null,
  is_custom   boolean not null default false,
  start_time  time,
  end_time    time,
  -- How many days it counts as on the letter. null for Custom (auto-calculated).
  day_value   numeric(2, 1) check (day_value in (0.5, 1)),
  sort_order  int not null default 0,
  check (is_custom or (start_time is not null and end_time is not null and end_time > start_time and day_value is not null))
);
create index session_presets_event_idx on public.session_presets (event_id);


-- Which coordinators look after which event.
create table public.event_coordinators (
  event_id    uuid not null references public.events (id) on delete cascade,
  profile_id  uuid not null references public.profiles (id) on delete cascade,
  primary key (event_id, profile_id)
);

-- Is the current user allowed to verify/edit submissions of this event?
create function public.can_manage_event(eid uuid)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select public.is_admin()
      or (public.my_role() = 'coordinator'
          and exists (select 1 from public.event_coordinators ec
                      where ec.event_id = eid and ec.profile_id = auth.uid()))
$$;

-- May the current user SEE submissions of this event? (adds read-only faculty)
create function public.can_view_event(eid uuid)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select public.my_role() = 'faculty' or public.can_manage_event(eid)
$$;


-- ---------------------------------------------------------------------
-- 7. VOLUNTEER SUBMISSIONS (private — never readable by the public)
-- ---------------------------------------------------------------------
create table public.submissions (
  id                uuid primary key default gen_random_uuid(),
  reference_no      text not null unique,          -- shown to the volunteer
  event_id          uuid not null references public.events (id) on delete restrict,
  team_id           uuid not null references public.teams (id) on delete restrict,
  full_name         text not null,
  roll_no           text not null,
  branch_id         uuid not null references public.branches (id),
  year              smallint not null check (year between 1 and 4),
  semester          smallint not null check (semester between 1 and 2),
  section           text not null,
  email             text not null,
  phone             text not null,
  certificate_path  text,                           -- file in Supabase Storage
  status            text not null default 'pending'
                    check (status in ('pending', 'verified', 'approved', 'letter_issued', 'rejected')),
  rejection_reason  text,
  verified_by       uuid references public.profiles (id) on delete set null,
  verified_at       timestamptz,
  approved_by       uuid references public.profiles (id) on delete set null,
  approved_at       timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- One submission per student per event. They edit it instead of re-submitting.
  unique (event_id, roll_no)
);
create index submissions_event_idx on public.submissions (event_id, status);
create index submissions_team_idx on public.submissions (team_id);

create trigger submissions_updated_at before update on public.submissions
  for each row execute function public.set_updated_at();


-- The days/sessions a volunteer worked (one row per day).
create table public.attendance_days (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references public.submissions (id) on delete cascade,
  work_date      date not null,
  session_label  text not null,                    -- "Morning", "Custom", ...
  start_time     time not null,
  end_time       time not null,
  day_value      numeric(2, 1) not null check (day_value in (0.5, 1)),
  -- true if a coordinator changed day_value by hand
  day_value_overridden boolean not null default false,
  check (end_time > start_time),
  unique (submission_id, work_date, start_time)
);
create index attendance_days_submission_idx on public.attendance_days (submission_id);


-- ---------------------------------------------------------------------
-- 8. ACTIVITY LOG — who did what, and when
-- ---------------------------------------------------------------------
create table public.activity_log (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  actor_name   text not null default '',
  action       text not null,              -- "event.update", "staff.create", ...
  entity_type  text not null default '',
  entity_id    text not null default '',
  summary      text not null default '',   -- human-readable sentence
  created_at   timestamptz not null default now()
);
create index activity_log_created_idx on public.activity_log (created_at desc);


-- =====================================================================
-- 9. SECURITY RULES (Row Level Security)
-- =====================================================================
alter table public.profiles            enable row level security;
alter table public.branches            enable row level security;
alter table public.class_sections      enable row level security;
alter table public.app_settings        enable row level security;
alter table public.events              enable row level security;
alter table public.teams               enable row level security;
alter table public.session_presets     enable row level security;
alter table public.event_coordinators  enable row level security;
alter table public.submissions         enable row level security;
alter table public.attendance_days     enable row level security;
alter table public.activity_log        enable row level security;

-- Extra safety: the public role gets no table access at all to private tables.
revoke all on public.profiles, public.event_coordinators, public.submissions,
              public.attendance_days, public.activity_log from anon;

-- Public information: everyone may READ. Only admins may change.
create policy "public read"  on public.branches        for select to anon, authenticated using (true);
create policy "admin write"  on public.branches        for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read"  on public.class_sections  for select to anon, authenticated using (true);
create policy "admin write"  on public.class_sections  for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read"  on public.app_settings    for select to anon, authenticated using (true);
create policy "admin write"  on public.app_settings    for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read"  on public.events          for select to anon, authenticated using (true);
create policy "admin write"  on public.events          for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read"  on public.teams           for select to anon, authenticated using (true);
create policy "admin write"  on public.teams           for all    to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read"  on public.session_presets for select to anon, authenticated using (true);
create policy "admin write"  on public.session_presets for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- Staff can see each other's names; admins manage profiles.
create policy "self or staff read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_staff());
create policy "admin write"        on public.profiles for all    to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "staff read"   on public.event_coordinators for select to authenticated using (public.is_staff());
create policy "admin write"  on public.event_coordinators for all    to authenticated using (public.is_admin()) with check (public.is_admin());

-- Submissions: coordinators of that event / faculty (read) / admins.
-- No INSERT policy: volunteers submit through our server (Phase 3).
create policy "staff read"        on public.submissions for select to authenticated
  using (public.can_view_event(event_id));
create policy "coordinator update" on public.submissions for update to authenticated
  using (public.can_manage_event(event_id)) with check (public.can_manage_event(event_id));
create policy "admin delete"      on public.submissions for delete to authenticated
  using (public.is_admin());

create policy "staff read" on public.attendance_days for select to authenticated
  using (exists (select 1 from public.submissions s
                 where s.id = submission_id and public.can_view_event(s.event_id)));
create policy "coordinator write" on public.attendance_days for all to authenticated
  using (exists (select 1 from public.submissions s
                 where s.id = submission_id and public.can_manage_event(s.event_id)))
  with check (exists (select 1 from public.submissions s
                      where s.id = submission_id and public.can_manage_event(s.event_id)));

-- Activity log: staff add their own entries; only admins read the log.
create policy "staff insert own" on public.activity_log for insert to authenticated
  with check (public.is_staff() and actor_id = (select auth.uid()));
create policy "admin read"       on public.activity_log for select to authenticated
  using (public.is_admin());


-- =====================================================================
-- 10. SAFE PUBLIC VIEWS
-- These views run with the owner's rights (so they can count private
-- rows) but only ever expose COUNTS and NAMES + TEAMS — never roll
-- numbers, phone numbers or emails.
-- =====================================================================
create view public.public_team_counts as
  select t.event_id,
         t.id as team_id,
         count(s.id)::int as volunteer_count
  from public.teams t
  left join public.submissions s
         on s.team_id = t.id and s.status in ('approved', 'letter_issued')
  group by t.event_id, t.id;

create view public.public_volunteer_wall as
  select s.event_id, s.full_name, t.name as team_name
  from public.submissions s
  join public.teams t  on t.id = s.team_id
  join public.events e on e.id = s.event_id
  where e.show_volunteer_wall
    and s.status in ('approved', 'letter_issued');

grant select on public.public_team_counts, public.public_volunteer_wall to anon, authenticated;
