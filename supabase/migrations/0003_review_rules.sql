-- =====================================================================
-- Migration 0003 — REVIEW RULES for submissions
-- Run after 0002_storage.sql (Supabase → SQL Editor → paste → Run).
--
-- These rules live in the database, so they hold even if someone
-- bypasses the website:
--   • Only ADMINS can give final approval (approved / letter issued).
--   • Once approved, only admins can change the submission or its days.
--   • "Verified by" / "Approved by" are filled in automatically with the
--     person who did it — nobody can fake them.
--   • A rejection must have a reason.
--   • A submission's team must belong to the same event.
-- Changes made by our server for volunteers (secret key, no logged-in
-- user) skip the staff-only rules.
-- =====================================================================

-- A rejection must always say why.
alter table public.submissions
  add constraint rejection_needs_reason
  check (status <> 'rejected' or coalesce(trim(rejection_reason), '') <> '');


create function public.enforce_submission_rules()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  actor_role text := public.my_role();
begin
  -- The team must belong to this event (for everyone, always).
  if not exists (select 1 from public.teams t where t.id = new.team_id and t.event_id = new.event_id) then
    raise exception 'The chosen team does not belong to this event';
  end if;

  if tg_op = 'UPDATE' then
    -- Nobody may change which event a submission belongs to, or its reference number.
    new.event_id := old.event_id;
    new.reference_no := old.reference_no;

    -- Staff-only rules (actor is null when our server saves for a volunteer).
    if actor is not null then
      if old.status in ('approved', 'letter_issued') and actor_role is distinct from 'admin' then
        raise exception 'This submission is already approved. Ask an admin to change it.';
      end if;
      if new.status in ('approved', 'letter_issued') and new.status <> old.status and actor_role is distinct from 'admin' then
        raise exception 'Only admins can give final approval.';
      end if;
    end if;

    -- Who verified / approved: set automatically, never typed in.
    if new.status is distinct from old.status then
      if new.status = 'verified' then
        new.verified_by := actor;  new.verified_at := now();
        new.approved_by := null;   new.approved_at := null;
      elsif new.status = 'approved' then
        new.approved_by := actor;  new.approved_at := now();
        new.verified_by := coalesce(old.verified_by, actor);
        new.verified_at := coalesce(old.verified_at, now());
      elsif new.status in ('pending', 'rejected') then
        new.verified_by := null;  new.verified_at := null;
        new.approved_by := null;  new.approved_at := null;
      else -- letter_issued keeps the approval details
        new.verified_by := old.verified_by;  new.verified_at := old.verified_at;
        new.approved_by := old.approved_by;  new.approved_at := old.approved_at;
      end if;
    else
      new.verified_by := old.verified_by;  new.verified_at := old.verified_at;
      new.approved_by := old.approved_by;  new.approved_at := old.approved_at;
    end if;

    -- The reason only makes sense while rejected.
    if new.status <> 'rejected' then
      new.rejection_reason := null;
    end if;
  end if;

  return new;
end;
$$;

create trigger submissions_rules
  before insert or update on public.submissions
  for each row execute function public.enforce_submission_rules();


-- Days of an approved submission can only be changed by admins.
create function public.enforce_attendance_day_rules()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  sub_status text;
begin
  select status into sub_status from public.submissions
  where id = coalesce(new.submission_id, old.submission_id);

  if auth.uid() is not null
     and sub_status in ('approved', 'letter_issued')
     and public.my_role() is distinct from 'admin' then
    raise exception 'This submission is already approved. Ask an admin to change its days.';
  end if;

  return coalesce(new, old);
end;
$$;

create trigger attendance_days_rules
  before insert or update or delete on public.attendance_days
  for each row execute function public.enforce_attendance_day_rules();


-- ---------------------------------------------------------------------
-- Replace ALL the days of one submission in a single step, so a
-- submission can never be left with half its days saved.
-- "security invoker" = runs with the caller's rights, so the normal
-- security rules (and the trigger above) still apply.
-- p_days example: [{"date":"2026-10-30","sessionLabel":"Morning",
--                   "startTime":"09:00","endTime":"12:00","dayValue":0.5,"overridden":false}]
-- ---------------------------------------------------------------------
create function public.replace_attendance_days(p_submission_id uuid, p_days jsonb)
returns void
language plpgsql
security invoker set search_path = ''
as $$
begin
  if jsonb_array_length(p_days) = 0 then
    raise exception 'At least one day is needed';
  end if;
  delete from public.attendance_days where submission_id = p_submission_id;
  insert into public.attendance_days
    (submission_id, work_date, session_label, start_time, end_time, day_value, day_value_overridden)
  select p_submission_id,
         (d ->> 'date')::date,
         d ->> 'sessionLabel',
         (d ->> 'startTime')::time,
         (d ->> 'endTime')::time,
         (d ->> 'dayValue')::numeric,
         coalesce((d ->> 'overridden')::boolean, false)
  from jsonb_array_elements(p_days) as d;
end;
$$;

revoke execute on function public.replace_attendance_days(uuid, jsonb) from anon;
