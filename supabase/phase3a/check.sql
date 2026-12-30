begin;
do $$
declare
  future timestamptz := now()+interval '1 day';
begin
  assert hire_pilot.ingest('test',1,'open',future);
  assert not hire_pilot.ingest('test',1,'open',future);
  assert exists(select from hire_pilot.active where notice_id='test');
  assert hire_pilot.ingest('test',2,'withdrawn',future);
  assert not exists(select from hire_pilot.active where notice_id='test');
  assert not hire_pilot.ingest('test',1,'open',future);
  assert hire_pilot.ingest('test',3,'open',now());
  assert not exists(select from hire_pilot.active where notice_id='test');
  begin
    perform hire_pilot.ingest('test',4,'open',future);
    raise exception 'simulated interruption';
  exception when raise_exception then
    null;
  end;
  assert (select revision=3 from hire_pilot.notices where notice_id='test');
  assert hire_pilot.ingest('test',4,'open',future);
  assert exists(select from hire_pilot.active where notice_id='test');
  assert (select count(*)=4 from hire_pilot.events where notice_id='test');
end $$;
rollback;
