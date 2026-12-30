-- Dedicated synthetic pilot only. All writes use one transaction per tick.
begin;
create schema if not exists hire_pilot;
revoke all on schema hire_pilot from public;

create table if not exists hire_pilot.notices (
  notice_id text primary key,
  revision int not null,
  state text not null check (state in ('open','withdrawn')),
  closes_at timestamptz not null
);
create table if not exists hire_pilot.events (
  notice_id text not null,
  revision int not null,
  state text not null,
  created_at timestamptz default clock_timestamp(),
  primary key (notice_id,revision)
);
create or replace view hire_pilot.active as
select * from hire_pilot.notices where state='open' and closes_at > now();

create or replace function hire_pilot.ingest(
  item text, version_no int, new_state text, deadline timestamptz
) returns boolean language plpgsql set search_path = '' as $$
begin
  insert into hire_pilot.notices as n values (item,version_no,new_state,deadline)
  on conflict (notice_id) do update
  set revision=excluded.revision, state=excluded.state, closes_at=excluded.closes_at
  where n.revision < excluded.revision;
  if not found then return false; end if;
  insert into hire_pilot.events(notice_id,revision,state)
  values (item,version_no,new_state);
  return true;
end;
$$;
revoke all on function hire_pilot.ingest from public;
commit;
