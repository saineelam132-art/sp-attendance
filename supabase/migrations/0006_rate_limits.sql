-- =====================================================================
-- Migration 0006 — simple RATE LIMITS for the public forms
-- Run after 0005 (Supabase → SQL Editor → paste → Run).
--
-- Stops scripts from flooding the volunteer form or guessing reference
-- numbers. Limits are generous because many students share the college
-- Wi-Fi (one internet address). We store a scrambled ("hashed") version
-- of the address, never the address itself.
-- =====================================================================

create table public.rate_limit_hits (
  id      bigint generated always as identity primary key,
  bucket  text not null,          -- e.g. "submit:<hashed address>"
  hit_at  timestamptz not null default now()
);
create index rate_limit_hits_idx on public.rate_limit_hits (bucket, hit_at);

-- Nobody reads this table through the website.
alter table public.rate_limit_hits enable row level security;
revoke all on public.rate_limit_hits from anon, authenticated;

-- Records one attempt and says whether it is allowed.
-- true  = allowed (fewer than p_max attempts in the last p_window_seconds)
-- false = too many, ask the person to wait
create function public.rate_limit_hit(p_bucket text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  recent integer;
begin
  select count(*) into recent
  from public.rate_limit_hits
  where bucket = p_bucket and hit_at > now() - make_interval(secs => p_window_seconds);

  if recent >= p_max then
    return false;
  end if;

  insert into public.rate_limit_hits (bucket) values (p_bucket);

  -- Tidy up old rows now and then (about 1 call in 50).
  if random() < 0.02 then
    delete from public.rate_limit_hits where hit_at < now() - interval '2 days';
  end if;
  return true;
end;
$$;

-- Only our server (secret key) may call it.
revoke execute on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
grant  execute on function public.rate_limit_hit(text, integer, integer) to service_role;
