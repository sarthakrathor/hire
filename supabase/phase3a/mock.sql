-- CI only, emulates Supabase network and scheduler interfaces.
create schema cron;
create schema net;
create schema vault;
create view vault.decrypted_secrets as
  select 'hire_phase3a_anon' as name, 'synthetic' as decrypted_secret;
create function cron.schedule(text,text,text) returns int language sql as 'select 1';
create function cron.unschedule(text) returns boolean language sql as 'select true';
create table net._http_response(id bigint,status_code int,headers jsonb,content text,created timestamptz);
create function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds int)
returns bigint language plpgsql as $$
declare
  step int := (params->>'step')::int;
  rev int := case when step<4 then 1 when step<6 then 2 when step<8 then 3 else 4 end;
begin
  assert headers->>'x-region'='ap-south-1';
  insert into net._http_response values(step,
    case when step=3 then 503 when headers->>'if-none-match'='"'||rev||'"' then 304 else 200 end,
    '{"x-pilot-region":"mock"}',jsonb_build_object('revision',rev,'state',
      case when rev=2 then 'withdrawn' else 'open' end,'expired',rev=3)::text,now());
  return step;
end $$;
\i supabase/phase3a/core.sql
\i supabase/phase3a/check.sql
create role anon;
create role authenticated;
create publication supabase_realtime;
\i supabase/phase3a/observe.sql
\i /tmp/hire-pilot.sql
do $$
begin
  for i in 1..12 loop
    perform hire_pilot.tick();
    perform hire_pilot.collect();
    assert (exists(select from hire_pilot.active)) = (i<4 or i>=8);
  end loop;
  assert (select count(*)=4 from public.hire_phase3a_signal);
  assert not has_table_privilege('anon','public.hire_phase3a_signal','INSERT');
  assert (select count(*)=10 from hire_pilot.requests);
  assert (select count(*)=4 from hire_pilot.events);
  assert (select count(*)=5 from hire_pilot.requests where http_status=304);
  assert (select count(*)=1 from hire_pilot.requests where http_status=503);
end $$;
