-- No visitor access. Run on the intended Supabase project only after verifying staging.
create table public.uk26_closed_frames (
  fixture_id text primary key check (fixture_id in ('uk26-semi-2','uk26-final')),
  snapshot jsonb not null
);
create table public.uk26_sync_budget (
  singleton boolean primary key default true check(singleton),
  utc_day date not null,
  calls integer not null default 0 check(calls between 0 and 45),
  last_ms bigint not null default 0,
  pause_until_ms bigint not null default 0
);
insert into public.uk26_sync_budget (utc_day) values ((now() at time zone 'UTC')::date);
alter table public.uk26_closed_frames enable row level security;
alter table public.uk26_sync_budget enable row level security;
revoke all on public.uk26_closed_frames,public.uk26_sync_budget from public,anon,authenticated;
grant select,insert,update on public.uk26_closed_frames,public.uk26_sync_budget to service_role;

-- Update a single locked row, enforcing a provider-wide cap across all workers/regions.
create function public.uk26_reserve_slot() returns boolean
language plpgsql set search_path='' as $$
declare
  t timestamptz := clock_timestamp();
  budget_day date := (t at time zone 'UTC')::date;
  ms bigint := floor(extract(epoch from t)*1000);
begin
  update public.uk26_sync_budget
    set calls=case when utc_day=budget_day then calls+1 else 1 end,
        utc_day=budget_day,last_ms=ms
    where singleton and ms>=pause_until_ms and ms-last_ms>=300000 and (utc_day<budget_day or (utc_day=budget_day and calls<45));
  return found;
end;
$$;

create function public.uk26_pause_sync(until_ms bigint) returns void
language sql set search_path='' as $$
  update public.uk26_sync_budget set pause_until_ms=greatest(pause_until_ms,until_ms) where singleton;
$$;

create function public.uk26_save_snapshot(fixture text, payload jsonb) returns boolean
language plpgsql set search_path='' as $$
begin
  if fixture is null or payload is null or fixture not in ('uk26-semi-2','uk26-final') or payload->>'id' is distinct from fixture
     or coalesce(payload->>'status','') not in ('scheduled','in_play','finished')
     or jsonb_typeof(payload->'observedAt') is distinct from 'number' or jsonb_typeof(payload->'receivedAt') is distinct from 'number' then return false; end if;
  insert into public.uk26_closed_frames as saved(fixture_id,snapshot) values(fixture,payload)
  on conflict(fixture_id) do update set snapshot=excluded.snapshot
    where saved.snapshot->>'status'<>'finished'
      and not (saved.snapshot->>'status'='in_play' and excluded.snapshot->>'status'='scheduled')
      and ((saved.snapshot->>'observedAt')::bigint,(saved.snapshot->>'receivedAt')::bigint)
          < ((excluded.snapshot->>'observedAt')::bigint,(excluded.snapshot->>'receivedAt')::bigint);
  return found;
end;
$$;

revoke all on function public.uk26_reserve_slot(),public.uk26_pause_sync(bigint),public.uk26_save_snapshot(text,jsonb) from public,anon,authenticated;
grant execute on function public.uk26_reserve_slot(),public.uk26_pause_sync(bigint),public.uk26_save_snapshot(text,jsonb) to service_role;
