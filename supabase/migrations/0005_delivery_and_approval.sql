-- =====================================================================
-- Migration 0005 — emailing letters + Faculty Advisor digital approval
-- Run after 0004_letters.sql (Supabase → SQL Editor → paste → Run).
-- =====================================================================

-- When a personal letter was emailed to the volunteer (so we don't send twice).
alter table public.letters
  add column emailed_at timestamptz,
  add column emailed_to text;

-- Optional digital approval by a Faculty Advisor account.
-- The letter's text stays frozen; the approval is shown as an extra line
-- on the PDF / Word file and on the public verification page.
alter table public.letters
  add column faculty_approved_by   uuid references public.profiles (id) on delete set null,
  add column faculty_approved_name text,
  add column faculty_approved_at   timestamptz;


-- Faculty accounts are read-only everywhere, EXCEPT this one action.
-- "security definer" lets it write the approval columns, after checking
-- that the caller really is an active Faculty Advisor account.
create function public.approve_letters(p_letter_ids uuid[])
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  approver_name text;
  changed integer;
begin
  if public.my_role() is distinct from 'faculty' then
    raise exception 'Only Faculty Advisor accounts can approve letters.';
  end if;

  select coalesce(nullif(full_name, ''), email) into approver_name
  from public.profiles where id = auth.uid();

  update public.letters
  set faculty_approved_by = auth.uid(),
      faculty_approved_name = approver_name,
      faculty_approved_at = now()
  where id = any (p_letter_ids)
    and is_current
    and faculty_approved_at is null;
  get diagnostics changed = row_count;

  insert into public.activity_log (actor_id, actor_name, action, entity_type, entity_id, summary)
  values (auth.uid(), approver_name, 'letters.faculty_approve', 'letter', array_to_string(p_letter_ids, ','),
          'Digitally approved ' || changed || ' letter(s)');
  return changed;
end;
$$;

-- PostgreSQL lets EVERYONE run a new function unless told otherwise.
-- Only logged-in users (and our server) may call these; the functions
-- themselves then check the role.
revoke execute on function public.approve_letters(uuid[]) from public, anon;
grant  execute on function public.approve_letters(uuid[]) to authenticated, service_role;

-- Same tightening for the "replace days" function from migration 0003.
revoke execute on function public.replace_attendance_days(uuid, jsonb) from public, anon;
grant  execute on function public.replace_attendance_days(uuid, jsonb) to authenticated, service_role;
