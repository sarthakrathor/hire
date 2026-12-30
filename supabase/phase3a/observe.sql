-- Optional synthetic Realtime probe, before pilot.sql. Only a time and integer are public.
begin;
create table public.hire_phase3a_signal (
  revision int primary key,
  emitted_at timestamptz default clock_timestamp()
);
alter table public.hire_phase3a_signal enable row level security;
revoke all on public.hire_phase3a_signal from anon,authenticated;
grant select on public.hire_phase3a_signal to anon,authenticated;
create policy read_synthetic_signals on public.hire_phase3a_signal
  for select to anon, authenticated using (true);
alter publication supabase_realtime add table public.hire_phase3a_signal;
create function hire_pilot.signal() returns trigger language plpgsql set search_path='' as $$
begin
  if new.notice_id='fixture' then
    insert into public.hire_phase3a_signal(revision) values(new.revision);
  end if;
  return new;
end $$;
create trigger signal after insert on hire_pilot.events
  for each row execute function hire_pilot.signal();
commit;
