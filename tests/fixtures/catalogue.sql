-- Disposable CI database only. Transaction time is fixed across all checks.
begin;
set local time zone 'UTC';
insert into public.organizations(slug, display_name, sector, published)
values ('demo','Synthetic employer','public',true), ('hidden','Hidden','public',false);
insert into public.notices(organization_id, normalized_reference, cycle, published, withdrawn)
select id, ref, 'test', ref <> 'draft', ref = 'cancel'
from public.organizations cross join unnest(array['open','cancel','draft']) ref;

insert into public.posts(notice_id, post_key, title, published, verified_at,
  opens_at, closes_at_exclusive, cutoff_precision, review_due_at, mode)
select n.id, k, 'Synthetic ' || k, k <> 'draft', now(),
  case when k = 'later' then now()+interval '1 day' else now()-interval '2 days' end,
  case when k in ('unknown','stale') then null
       when k in ('ended','extended') then now() else now()+interval '2 days' end,
  case when k in ('unknown','stale') then 'unknown' else 'instant' end,
  case when k = 'stale' then now() else now()+interval '1 day' end,
  case when k = 'walk' then 'walk_in' else 'online' end
from public.notices n cross join unnest(array['walk','unknown','ended','extended','stale','later','draft']) k;

do $$
begin
  begin
    insert into public.posts(notice_id,post_key,title) select id,'walk','Duplicate' from public.notices;
    raise exception 'duplicate accepted';
  exception when unique_violation then null;
  end;
  begin
    update public.posts set opens_at = closes_at_exclusive where post_key = 'walk';
    raise exception 'empty window accepted';
  exception when check_violation then null;
  end;
  begin
    update public.posts set review_due_at = null where post_key = 'unknown';
    raise exception 'missing review accepted';
  exception when check_violation then null;
  end;
  if (date '2026-07-15' + 1)::timestamp at time zone 'Asia/Kolkata'
      <> timestamptz '2026-07-15 18:30Z' then raise exception 'IST conversion'; end if;
end $$;
update public.posts set closes_at_exclusive = now()+interval '3 days',
  version = version+1 where post_key = 'extended';

set local role anon;
do $$
begin
  if (select count(*) from public.organizations) <> 1
    or (select count(*) from public.notices) <> 2
    or (select count(*) from public.posts) <> 12
    or (select count(*) from public.catalogue where state='withdrawn') <> 6
    or (select array_agg(post_key order by post_key) from public.catalogue where state='active')
       is distinct from array['extended','unknown','walk']
    or not exists (select from public.catalogue where state='review' and post_key='stale')
    or not exists (select from public.catalogue where state='upcoming' and post_key='later')
    or not exists (select from public.catalogue where state='expired' and post_key='ended')
    then raise exception 'visibility or lifecycle mismatch'; end if;
  begin
    delete from public.posts;
    raise exception 'anonymous delete allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
set local role authenticated;
do $$
begin
  if (select count(*) from public.catalogue) <> 12 then raise exception 'signed-in visibility'; end if;
  if exists (select from unnest(array['anon','authenticated']) r
    cross join unnest(array['public.organizations','public.notices','public.posts','public.catalogue']) t
    where has_table_privilege(r,t,'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'))
    then raise exception 'unexpected write grants'; end if;
end $$;
rollback;
