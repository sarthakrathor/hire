-- Disposable stack only. Fixtures, cron changes and budgets roll back together.
begin;
do $$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); r public.discovery_runs;
begin
 assert hire_internal.response_action(304,null)='unchanged';
 assert hire_internal.response_action(429,null)='rate_limited';
 assert hire_internal.response_action(0,null)='retry';
 assert hire_internal.response_action(302,null)='reject_redirect';
 assert hire_internal.response_action(200,'{"items":{}}')='quarantine';
 assert hire_internal.response_action(200,'{"schema":"demo-1","items":[]}')='accept';
 assert (select count(*) from hire_internal.discovery_budget where not enabled)=20;
 insert into auth.users(id) values (a),(b);
 insert into public.search_profiles(owner_id,slot,name,keywords) values
 (a,1,'Software','software'),(a,2,'React','react'),(b,1,'All','');
 insert into public.discovery_runs(owner_id) values(a);
 select * into r from public.discovery_runs where owner_id=a;
 perform hire_internal.discover(r);
 perform hire_internal.discover(r);
 perform hire_internal.discovery_tick();
 assert (select count(*) from public.discovery_events)=3;
 assert (select count(*) from public.notifications where cardinality(matched)=2)=1;
 update public.discovery_events set dispatched_at=null;
 perform hire_internal.dispatch_events();
 assert (select count(*) from public.notifications)=1;
 update public.search_profiles set keywords='unrelated' where owner_id=a;
 update public.discovery_runs set due_at=now() where owner_id=a;
 perform hire_internal.discovery_tick();
 assert (select count(*) from public.notifications)=2;
 assert exists(select from public.notifications where matched=array['Prior match']);
 update public.discovery_runs set due_at=now() where owner_id=a;
 perform hire_internal.discovery_tick();
 assert exists(select from public.discovery_events where kind='Withdrawn' and (job->>'withdrawn')::boolean);
 update hire_internal.discovery_budget set ceiling=used where source='synthetic';
 insert into public.discovery_runs(owner_id) values (b);
 perform hire_internal.discovery_tick();
 assert exists(select from public.discovery_runs where owner_id=b and status='paused');
 assert not exists(select from cron.job where jobname='hire-demo-7');
 assert not exists(select from public.notifications where owner_id=b);
end $$;
rollback;
