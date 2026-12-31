-- A closed, synthetic input channel. No network or application URLs accepted.
create extension if not exists pg_cron;
alter table public.search_profiles add column alerts_enabled boolean not null default true;
grant update(alerts_enabled) on public.search_profiles to authenticated;

create table public.discovery_runs(
 owner_id uuid primary key default auth.uid() references auth.users on delete cascade,
 stage integer not null default 0 check(stage between 0 and 3),
 status text not null default 'queued' check(status in ('queued','complete','paused','failed')),
 started_at timestamptz not null default now(),
 due_at timestamptz not null default now(),
 attempts integer not null default 0, last_error text
);
create table public.discovery_events(
 id bigint generated always as identity primary key,
 owner_id uuid not null references public.discovery_runs on delete cascade,
 job_key text not null, version int not null, kind text not null,
 job jsonb not null, created_at timestamptz not null default clock_timestamp(),
 dispatched_at timestamptz, unique(owner_id,job_key,version),
 unique(owner_id,id)
);
create index pending_events on public.discovery_events(id) where dispatched_at is null;
create table public.notifications(
 owner_id uuid not null references auth.users on delete cascade,
 event_id bigint not null, matched text[] not null,
 created_at timestamptz not null default clock_timestamp(), is_read boolean not null default false,
 primary key(owner_id,event_id),
 foreign key(owner_id,event_id) references public.discovery_events(owner_id,id) on delete cascade
);
alter table public.discovery_runs enable row level security;
alter table public.discovery_events enable row level security;
alter table public.notifications enable row level security;
revoke all on public.discovery_runs,public.discovery_events,public.notifications from public,anon,authenticated;
grant select on public.discovery_runs,public.discovery_events,public.notifications to authenticated;
grant insert(owner_id) on public.discovery_runs to authenticated;
grant update(is_read) on public.notifications to authenticated;
create policy read_runs on public.discovery_runs for select to authenticated using(owner_id=(select auth.uid()));
create policy request_run on public.discovery_runs for insert to authenticated with check(
 owner_id=(select auth.uid()) and exists(select from public.search_profiles where alerts_enabled and owner_id=(select auth.uid()))
);
create policy read_events on public.discovery_events for select to authenticated using(owner_id=(select auth.uid()));
create policy read_inbox on public.notifications for select to authenticated using(owner_id=(select auth.uid()));
create policy read_flags on public.notifications for update to authenticated
 using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
alter publication supabase_realtime add table public.notifications,public.discovery_runs;

create table hire_internal.discovery_budget(
 source text primary key, enabled boolean not null default false,
 next_due_at timestamptz, min_interval interval, blocked_until timestamptz,
 check(source = 'synthetic' or (not enabled and next_due_at is null)),
 used integer not null default 0, ceiling integer not null default 200,
 check(used between 0 and ceiling)
);
insert into hire_internal.discovery_budget(source,enabled) values ('synthetic',true);
-- External entries are metadata only. No transport can be selected from the browser.
insert into hire_internal.discovery_budget(source) values
 ('ISRO'),
 ('DRDO RAC'),
 ('C-DAC'),
 ('NIC'),
 ('NIELIT'),
 ('DIC'),
 ('MeitY'),
 ('CSIR'),
 ('IIT Delhi'),
 ('IIT Bombay'),
 ('BEL'),
 ('BHEL'),
 ('ONGC'),
 ('NTPC'),
 ('GAIL'),
 ('SBI'),
 ('RBI'),
 ('SEBI'),
 ('NABARD'),
 ('IBPS');
revoke all on hire_internal.discovery_budget from public,anon,authenticated;

-- A closed transport contract for future adapters. Never follow redirects.
create function hire_internal.response_action(code int, payload jsonb)
returns text language sql immutable set search_path='' as $$
 select case when code=304 then 'unchanged'
  when code=429 then 'rate_limited'
  when code=0 or code between 500 and 599 then 'retry'
  when code between 300 and 399 then 'reject_redirect'
  when code=200 and jsonb_typeof(payload->'items')='array'
    and payload->>'schema'='demo-1' then 'accept'
  else 'quarantine' end
$$;
revoke all on function hire_internal.response_action(int,jsonb) from public,anon,authenticated;

create function hire_internal.matches(p public.search_profiles,j jsonb) returns boolean
language sql stable set search_path='' as $$
 select p.alerts_enabled and (p.experience is null or p.experience >= (j->>'years')::int)
 and not exists(select from regexp_split_to_table(lower(p.keywords),'\s+') word
  where strpos(lower(concat_ws(' ',j->>'title',j->>'employer',j->>'skills',j->>'city',j->>'id')),word)=0)
 and not exists(select from jsonb_each_text(p.filters) f where f.value<>'' and
   case when f.key='deadline' then case when f.value in ('3','7','14','30')
    then (j->>'end')::int - ((now() at time zone 'Asia/Kolkata')::date-date '1970-01-01')>f.value::int
    else true end
   else (j->>f.key) is distinct from f.value end)
$$;

-- Normalized synthetic adapter. Only the server chooses keys, dates and versions.
create function hire_internal.discover(r public.discovery_runs) returns void
language plpgsql set search_path='' as $$
declare d int:=(r.started_at at time zone 'Asia/Kolkata')::date-date '1970-01-01';
begin
 insert into public.discovery_events(owner_id,job_key,version,kind,job)
 select r.owner_id,k,case when r.stage=0 then 1 else 2 end,
   case r.stage when 0 then 'New match' when 1 then 'Deadline extended' else 'Withdrawn' end,
   jsonb_build_object('id',k,'title',title,'org',org,'employer',employer,'city',city,'skills',skills,
      'years',yrs,'seats',seats,'degree','B.Tech','mode','Online','start',d,
      'end',d+days+case when r.stage=1 then 7 else 0 end,'withdrawn',r.stage=2)
 from (values
  ('SIM-201','Software Engineer',0,'Digital Systems Institute','Bengaluru','React, SQL',2,4,7),
  ('SIM-202','Data Engineer',5,'Civic Data Mission','New Delhi','Python, SQL',1,6,2),
  ('SIM-203','Field Deployment Engineer',2,'Public Mobility Centre','Mumbai','Linux, Networks',3,8,6)
 ) v(k,title,org,employer,city,skills,yrs,seats,days)
 where r.stage=0 or (r.stage=1 and k='SIM-201') or (r.stage=2 and k='SIM-202')
 on conflict(owner_id,job_key,version) do nothing;
end $$;

create function hire_internal.dispatch_events() returns void
language plpgsql set search_path='' as $$
declare e public.discovery_events; names text[];
begin
 for e in select * from public.discovery_events where dispatched_at is null order by id limit 150 for update skip locked loop
   select array_agg(p.name order by p.slot) into names from public.search_profiles p
    where p.owner_id=e.owner_id and p.updated_at<=e.created_at and hire_internal.matches(p,e.job);
   if e.version>1 and names is null and exists(
      select from public.notifications n join public.discovery_events x on x.id=n.event_id
      where n.owner_id=e.owner_id and x.job_key=e.job_key and x.version<e.version
   ) and exists(select from public.search_profiles where owner_id=e.owner_id and alerts_enabled)
   then names:=array['Prior match']; end if;
   if names is not null and (e.kind='Withdrawn' or
      (e.job->>'end')::int >= ((now() at time zone 'Asia/Kolkata')::date-date '1970-01-01'))
      and not exists(select from public.discovery_events x where x.owner_id=e.owner_id and x.job_key=e.job_key and x.version>e.version)
   then insert into public.notifications(owner_id,event_id,matched) values(e.owner_id,e.id,names)
       on conflict do nothing;
   end if;
   update public.discovery_events set dispatched_at=clock_timestamp() where id=e.id;
 end loop;
end $$;

-- Transaction locks expire on rollback or disconnect. No external leases needed.
create function hire_internal.discovery_tick() returns void
language plpgsql set search_path='' as $$
declare r public.discovery_runs;
begin
 perform pg_advisory_xact_lock(701001);
 for r in select * from public.discovery_runs where status='queued' and due_at<=now()
   order by due_at limit 50 for update skip locked loop
   update hire_internal.discovery_budget set used=used+1 where source='synthetic' and enabled and used<ceiling;
   if not found then
     update public.discovery_runs set status='paused',last_error='budget' where owner_id=r.owner_id;
     continue;
   end if;
   begin
     perform hire_internal.discover(r);
     update public.discovery_runs set stage=stage+1,status=case when stage=2 then 'complete' else 'queued' end,
       attempts=0,last_error=null,due_at=now()+interval '12 seconds' where owner_id=r.owner_id;
   exception when others then
     update public.discovery_runs set attempts=attempts+1,last_error=sqlstate,
       status=case when attempts>=2 then 'failed' else 'queued' end,
       due_at=now()+interval '30 seconds' where owner_id=r.owner_id;
   end;
 end loop;
 perform hire_internal.dispatch_events();
 if not exists(select from public.discovery_runs where status='queued')
    and not exists(select from public.discovery_events where dispatched_at is null)
    and exists(select from cron.job where jobname='hire-demo-7') then
   perform cron.unschedule('hire-demo-7');
 end if;
end $$;

-- Bound the schedule even if a worker fails outside a single request.
create function hire_internal.run_demo() returns void language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(701001);
 if exists(select from public.discovery_runs where status='queued' and started_at < now()-interval '5 minutes')
 or (not exists(select from public.discovery_runs where status='queued') and
 exists(select from public.discovery_events where dispatched_at is null and created_at < now()-interval '5 minutes')) then
   update public.discovery_runs set status='failed',last_error='timeout' where status='queued';
   perform cron.unschedule('hire-demo-7');
   return;
 end if;
 perform hire_internal.discovery_tick();
end $$;
revoke all on function hire_internal.run_demo() from public,anon,authenticated;
create function hire_internal.wake_demo() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(701001);
 if not exists(select from cron.job where jobname='hire-demo-7') then
   perform cron.schedule('hire-demo-7','15 seconds','select hire_internal.run_demo()');
 end if;
 return new;
end $$;
revoke all on function hire_internal.matches(public.search_profiles,jsonb),
 hire_internal.discover(public.discovery_runs),hire_internal.dispatch_events(),
 hire_internal.discovery_tick(),hire_internal.wake_demo() from public,anon,authenticated;
create trigger wake_demo after insert on public.discovery_runs for each row execute function hire_internal.wake_demo();
