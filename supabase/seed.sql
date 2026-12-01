-- =====================================================================
-- SEED DATA — starting data so the site isn't empty.
-- Run AFTER migrations/0001_init.sql, once, on a fresh database.
-- (Supabase dashboard → SQL Editor → paste → Run)
--
-- Volunteer names below are MADE UP for testing. Delete them before the
-- real launch with:   delete from public.submissions;
-- =====================================================================

-- ---------- Branches (admins can edit these on the "Branches" page) ----------
insert into public.branches (code, name, hod_name, sort_order) values
  ('MECH',  'Mechanical Engineering',                      'Dr. B. Govinda Rao', 1),
  ('MRB',   'Mechanical Engineering (Robotics)',           '', 2),
  ('CSE',   'Computer Science and Engineering',            '', 3),
  ('ECE',   'Electronics and Communication Engineering',   '', 4),
  ('EEE',   'Electrical and Electronics Engineering',      '', 5),
  ('CIVIL', 'Civil Engineering',                           '', 6),
  ('IT',    'Information Technology',                      '', 7),
  ('CHEM',  'Chemical Engineering',                        '', 8)
on conflict (code) do nothing;

-- ---------- Sections: every branch, years 1–4, sections 1 and 2 ----------
-- Faculty Advisor names are blank: fill them in on the "Branches" page.
insert into public.class_sections (branch_id, year, section)
select b.id, y, s
from public.branches b, generate_series(1, 4) y, unnest(array['1', '2']) s
on conflict do nothing;

-- ---------- Settings ----------
insert into public.app_settings (id, chapter_faculty_advisor_name, team_letter_cc_branch_id)
select 1, 'Dr. A. Shanmukh Sudhir', id from public.branches where code = 'MECH'
on conflict (id) do nothing;


-- ---------- Events ----------
insert into public.events
  (slug, name, short_description, description, venue, start_date, end_date,
   work_period_start, work_period_end, status, submission_opens_at, submission_closes_at, show_volunteer_wall)
values
  ('iot-in-modern-ac-2026', 'IoT in Modern Air Conditioning Systems',
   'One-day hands-on workshop on smart sensors, connected controls and remote monitoring for AC systems.',
   E'A one-day hands-on workshop where participants wired up temperature and humidity sensors, connected them to a microcontroller, and built a live dashboard to monitor and control an air-conditioning unit.\n\nThe event was run end-to-end by student volunteers across registration, technical setup, hospitality and digital media.',
   'Seminar Hall, Mechanical Engineering Block, GVPCE', '2026-10-31', '2026-10-31',
   '2026-10-20', '2026-10-31', 'completed', '2026-10-31 09:00+05:30', '2026-12-31 23:59+05:30', true),

  ('energy-conservation-week-2026', 'Energy Conservation Week — Poster Contest',
   'Three days of posters, quizzes and stalls on saving energy in buildings and cooling systems.',
   'Students from all branches present posters on energy-efficient cooling, green buildings and smart controls. Includes a quiz round and an exhibition of refrigeration lab models.',
   'Central Library Foyer, GVPCE', '2026-11-30', '2026-12-02',
   '2026-11-25', '2026-12-02', 'ongoing', '2026-11-30 09:00+05:30', '2026-12-06 23:59+05:30', false),

  ('hvac-load-calculation-2027', 'HVAC Load Calculation Workshop',
   'Two-day workshop on calculating cooling loads for real buildings, using industry tools.',
   'Learn how engineers decide how big an air-conditioning system should be. Day 1 covers heat gain basics; Day 2 is a hands-on session with load calculation software.',
   'CAD Lab, Mechanical Engineering Block, GVPCE', '2027-01-09', '2027-01-10',
   '2027-01-02', '2027-01-10', 'upcoming', '2027-01-09 09:00+05:30', '2027-01-13 23:59+05:30', false),

  ('cold-storage-industrial-visit-2027', 'Industrial Visit — Cold Storage Plant',
   'See large-scale refrigeration in action at a food cold-storage facility near Visakhapatnam.',
   'A guided visit to a working cold-storage plant: compressors, condensers, ammonia refrigeration and temperature monitoring in a real industrial setting.',
   'Cold storage facility, Visakhapatnam (bus from GVPCE main gate)', '2027-02-06', '2027-02-06',
   '2027-02-01', '2027-02-06', 'upcoming', '2027-02-06 09:00+05:30', '2027-02-09 23:59+05:30', false),

  ('chiller-plant-expert-talk-2026', 'Expert Talk: Chiller Plant Optimisation',
   'An industry expert on how large buildings cut cooling energy bills with smarter chiller plants.',
   'An evening talk by an HVAC industry professional on chiller sequencing, variable-speed pumping and how data is used to run large cooling plants efficiently.',
   'Auditorium, GVPCE', '2026-08-22', '2026-08-22',
   '2026-08-18', '2026-08-22', 'closed', '2026-08-22 09:00+05:30', '2026-08-25 23:59+05:30', false)
on conflict (slug) do nothing;

-- ---------- Default teams for every event ----------
insert into public.teams (event_id, name, sort_order, coordinator_name, coordinator_title)
select e.id, t.name, t.ord, t.coord, t.title
from public.events e
cross join (values
  ('Registration & Help Desk Team',     1, '', 'Registration Coordinator'),
  ('Technical & Hospitality Team',      2, '', 'Technical Coordinator'),
  ('Social Media / Digital Media Team', 3, 'P. S. Kedar', 'Joint Digital Media Coordinator')
) as t(name, ord, coord, title)
where not exists (select 1 from public.teams x where x.event_id = e.id);

-- ---------- Default sessions for every event ----------
insert into public.session_presets (event_id, label, is_custom, start_time, end_time, day_value, sort_order)
select e.id, s.label, s.is_custom, s.st::time, s.et::time, s.dv, s.ord
from public.events e
cross join (values
  ('Morning',   false, '09:00', '12:00', 0.5, 1),
  ('Afternoon', false, '12:00', '15:30', 0.5, 2),
  ('Full Day',  false, '09:00', '15:30', 1.0, 3),
  ('Custom',    true,  null,    null,    null, 4)
) as s(label, is_custom, st, et, dv, ord)
where not exists (select 1 from public.session_presets x where x.event_id = e.id);


-- ---------- Sample volunteers (MADE-UP names) ----------
-- A temporary helper: adds `how_many` volunteers to one team of one event.
create function pg_temp.seed_volunteers(
  event_slug text, team_no int, how_many int, new_status text, first_no int
) returns void language plpgsql as $$
declare
  firsts text[] := array['Aarav','Bhavya','Charan','Divya','Eswar','Gayathri','Harsha','Ishita',
                         'Jaswanth','Keerthi','Lokesh','Meghana','Nikhil','Pranavi','Rahul','Sahithi',
                         'Tarun','Usha','Varun','Yamini'];
  lasts  text[] := array['K.','M.','P.','R.','S.','T.','V.','Y.'];
  ev public.events;
  tm public.teams;
  br uuid;
  sub_id uuid;
  n int;
begin
  select * into ev from public.events where slug = event_slug;
  select * into tm from public.teams where event_id = ev.id order by sort_order offset team_no - 1 limit 1;
  for i in 1..how_many loop
    n := first_no + i;
    select id into br from public.branches where code = (case when n % 3 = 0 then 'MRB' else 'MECH' end);
    insert into public.submissions
      (reference_no, event_id, team_id, full_name, roll_no, branch_id, year, semester, section,
       email, phone, status, rejection_reason)
    values
      ('ISH26-' || upper(substr(md5(event_slug || n), 1, 6)), ev.id, tm.id,
       lasts[1 + n % 8] || ' ' || firsts[1 + n % 20],
       '3231032100' || lpad(n::text, 2, '0'),
       br, 2, 1, (1 + n % 2)::text,
       'volunteer' || n || '@example.com', '9' || lpad((900000000 + n)::text, 9, '0'),
       new_status,
       case when new_status = 'rejected' then 'Date 26/10 is outside the work period — please correct.' end)
    returning id into sub_id;

    -- Everyone worked the event day (full day)…
    insert into public.attendance_days (submission_id, work_date, session_label, start_time, end_time, day_value)
    values (sub_id, ev.end_date, 'Full Day', '09:00', '15:30', 1);
    -- …and every third volunteer also helped on a prep afternoon.
    if n % 3 = 0 then
      insert into public.attendance_days (submission_id, work_date, session_label, start_time, end_time, day_value)
      values (sub_id, ev.end_date - 1, 'Afternoon', '12:00', '15:30', 0.5);
    end if;
  end loop;
end;
$$;

-- IoT workshop: 9 + 8 + 11 approved, plus a few still in the queue
select pg_temp.seed_volunteers('iot-in-modern-ac-2026', 1, 9,  'approved', 0);
select pg_temp.seed_volunteers('iot-in-modern-ac-2026', 2, 8,  'approved', 9);
select pg_temp.seed_volunteers('iot-in-modern-ac-2026', 3, 11, 'approved', 17);
select pg_temp.seed_volunteers('iot-in-modern-ac-2026', 1, 3,  'pending',  28);
select pg_temp.seed_volunteers('iot-in-modern-ac-2026', 3, 2,  'verified', 31);
select pg_temp.seed_volunteers('iot-in-modern-ac-2026', 2, 1,  'rejected', 33);
-- Expert talk (closed): letters already issued
select pg_temp.seed_volunteers('chiller-plant-expert-talk-2026', 1, 6, 'letter_issued', 40);
select pg_temp.seed_volunteers('chiller-plant-expert-talk-2026', 2, 5, 'letter_issued', 46);
select pg_temp.seed_volunteers('chiller-plant-expert-talk-2026', 3, 4, 'letter_issued', 51);
