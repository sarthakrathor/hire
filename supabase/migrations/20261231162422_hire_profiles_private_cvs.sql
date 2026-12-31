-- Supabase Auth and Storage required. Never expose this schema through PostgREST.
create schema hire_internal;
revoke all on schema hire_internal from public, anon, authenticated;
create table hire_internal.members (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  position integer unique not null check (position between 1 and 50)
);
alter table hire_internal.members enable row level security;

create table public.search_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 6),
  name text not null check (name=btrim(name) and length(name) between 1 and 48),
  keywords text not null default '' check (length(keywords)<=160),
  skills text not null default '' check (length(skills)<=300),
  experience smallint check (experience between 0 and 80),
  filters jsonb not null default '{}' check (
    jsonb_typeof(filters)='object' and octet_length(filters::text)<=900 and
    filters - array['city','employer','degree','years','mode','deadline']::text[] = '{}'::jsonb and
    not jsonb_path_exists(filters,'$.* ? (@.type() != "string")')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id,slot)
);
create unique index profile_names on public.search_profiles(owner_id,lower(name));
alter table public.search_profiles enable row level security;
revoke all on public.search_profiles from public,anon,authenticated;
grant select,delete,insert(slot,name,keywords,skills,experience,filters),
  update(name,keywords,skills,experience,filters) on public.search_profiles to authenticated;
create policy own_profiles on public.search_profiles for all to authenticated
  using (owner_id=(select auth.uid()))
  with check (owner_id=(select auth.uid()) and not coalesce((select auth.jwt()->>'is_anonymous')::boolean,false));

-- Serialize admission. The slot stays bound to this identity until account removal.
create function hire_internal.profile_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare available integer;
begin
  if tg_op='DELETE' then
    if exists (select from storage.objects where bucket_id='hire-cvs'
       and name=old.owner_id::text||'/'||old.slot::text||'.pdf') then
      raise exception 'Remove the profile PDF first';
    end if;
    return old;
  end if;
  if tg_op='INSERT' then
    perform pg_advisory_xact_lock(602019);
    if not exists(select from hire_internal.members where owner_id=new.owner_id) then
      select i into available from generate_series(1,50) i
        where not exists(select from hire_internal.members where position=i) order by i limit 1;
      if available is null then raise exception 'Beta capacity reached'; end if;
      insert into hire_internal.members values (new.owner_id,available);
    end if;
  end if;
  new.updated_at=now();
  return new;
end $$;
revoke all on function hire_internal.profile_guard() from public,anon,authenticated;
create trigger guard_profile before insert or update or delete on public.search_profiles
  for each row execute function hire_internal.profile_guard();

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('hire-cvs','hire-cvs',false,2097152,array['application/pdf']);
create policy cv_read on storage.objects for select to authenticated using (
  bucket_id='hire-cvs' and (storage.foldername(name))[1]=(select auth.uid())::text
);
create policy cv_remove on storage.objects for delete to authenticated using (
  bucket_id='hire-cvs' and (storage.foldername(name))[1]=(select auth.uid())::text
);
create policy cv_create on storage.objects for insert to authenticated with check (
  bucket_id='hire-cvs' and exists (
    select from public.search_profiles p where p.owner_id=(select auth.uid())
    and storage.objects.name=p.owner_id::text||'/'||p.slot::text||'.pdf'
  )
);
