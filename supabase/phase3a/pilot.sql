-- Run once in a dedicated Free project with pg_cron and pg_net enabled.
-- Replace PROJECT_REF with the public project reference before executing.
begin;
create table hire_pilot.settings (
  ref text primary key check (ref ~ '^[a-z0-9]{20}$'),
  stop_at timestamptz not null
);
insert into hire_pilot.settings values ('PROJECT_REF',now()+interval '12 minutes');

create table hire_pilot.requests (
  step int primary key,
  request_id bigint unique not null,
  sent_at timestamptz not null,
  received_at timestamptz,
  processed_at timestamptz,
  http_status int,
  region text,
  outcome text,
  changed boolean
);

create function hire_pilot.tick() returns void language plpgsql set search_path='' as $$
declare
  config hire_pilot.settings;
  n int;
  tag text;
  rid bigint;
begin
  if not pg_try_advisory_xact_lock(8031201) then return; end if;
  select * into strict config from hire_pilot.settings;
  select count(*)+1 into n from hire_pilot.requests;
  if n > 10 or now() >= config.stop_at then
    perform cron.unschedule('hire-phase3a-send');
    return;
  end if;
  select '"' || revision || '"' into tag from hire_pilot.notices where notice_id='fixture';
  rid := net.http_get(
    url := 'https://' || config.ref || '.supabase.co/functions/v1/hire-phase3a',
    params := jsonb_build_object('step',n),
    headers := jsonb_build_object(
      'authorization','Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='hire_phase3a_anon'),
      'x-region','ap-south-1','if-none-match',coalesce(tag,'"initial"')),
    timeout_milliseconds := 15000
  );
  insert into hire_pilot.requests(step,request_id,sent_at) values (n,rid,clock_timestamp());
end $$;

create function hire_pilot.collect() returns void language plpgsql set search_path='' as $$
declare
  item record;
  body jsonb;
  result text;
  updated boolean;
begin
  for item in
    select q.step,q.request_id,r.status_code,r.headers,r.content,r.created
    from hire_pilot.requests q left join net._http_response r on r.id=q.request_id
    where q.processed_at is null and (r.id is not null or q.sent_at < now()-interval '45 seconds')
    order by q.step for update of q skip locked
  loop
    updated := false;
    result := 'failed';
    if item.status_code=304 then
      result := 'unchanged';
    elsif item.status_code=200 then
      begin
        body := item.content::jsonb;
        if (body->>'revision')::int between 1 and 4 and body->>'state' in ('open','withdrawn')
          and jsonb_typeof(body->'expired')='boolean' then
          updated := hire_pilot.ingest('fixture',(body->>'revision')::int,body->>'state',
            case when (body->>'expired')::boolean then now() else now()+interval '1 day' end);
          result := case when updated then 'applied' else 'duplicate' end;
        else
          result := 'invalid';
        end if;
      exception when data_exception then result := 'invalid';
      end;
    end if;
    update hire_pilot.requests set received_at=item.created,processed_at=clock_timestamp(),
      http_status=item.status_code,region=item.headers->>'x-pilot-region',outcome=result,changed=updated
    where request_id=item.request_id;
  end loop;
  if (select count(*) from hire_pilot.requests where processed_at is not null)=10
      or now() >= (select stop_at + interval '1 minute' from hire_pilot.settings) then
    perform cron.unschedule('hire-phase3a-collect');
  end if;
end $$;

revoke all on function hire_pilot.tick(), hire_pilot.collect() from public;
select cron.schedule('hire-phase3a-send','* * * * *','select hire_pilot.tick()');
select cron.schedule('hire-phase3a-collect','5 seconds','select hire_pilot.collect()');
commit;
