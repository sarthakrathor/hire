-- Phase 4. Apply as one transaction. No seeds, feeds or schedules.
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  display_name text not null check (btrim(display_name) <> ''),
  aliases text[] not null default '{}',
  sector text not null,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations,
  reference text,
  normalized_reference text,
  cycle text,
  official_url text check (official_url ~ '^https://[^[:space:]]+$'),
  issued_on date,
  first_seen_at timestamptz not null default now(),
  published boolean not null default false,
  withdrawn boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, cycle, normalized_reference)
);
create index notices_issued on public.notices (organization_id, issued_on desc);
create index notices_seen on public.notices (first_seen_at desc, id desc);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references public.notices,
  post_key text not null check (btrim(post_key) <> ''),
  title text not null check (btrim(title) <> ''),
  role_family text,
  employment_type text,
  locations text[],
  skills text[],
  degrees text[],
  disciplines text[],
  experience_months integer check (experience_months >= 0),
  vacancies integer check (vacancies >= 0),
  pay_min numeric(14,2) check (pay_min >= 0),
  pay_max numeric(14,2) check (pay_max >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  pay_period text,
  gate_required boolean,
  conditions jsonb check (jsonb_typeof(conditions) = 'object'),
  evidence_locator text,
  mode text check (mode in ('online','email','postal','walk_in')),
  opens_at timestamptz,
  closes_at_exclusive timestamptz,
  cutoff_precision text not null default 'unknown'
    check (cutoff_precision in ('unknown','date','instant')),
  original_date_text text,
  time_zone text not null default 'Asia/Kolkata',
  review_due_at timestamptz,
  published boolean not null default false,
  withdrawn boolean not null default false,
  version integer not null default 1 check (version > 0),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (notice_id, post_key),
  check (pay_min <= pay_max),
  check (opens_at < closes_at_exclusive),
  check ((cutoff_precision = 'unknown') = (closes_at_exclusive is null)),
  check (not published or (verified_at is not null and
    (closes_at_exclusive is not null or
     (review_due_at is not null and isfinite(review_due_at)))))
);
create index posts_close on public.posts (closes_at_exclusive);
create index posts_new on public.posts (created_at desc, id desc);

alter table public.organizations enable row level security;
alter table public.notices enable row level security;
alter table public.posts enable row level security;
create policy visible_organizations on public.organizations for select
  to anon, authenticated using (published);
create policy visible_notices on public.notices for select
  to anon, authenticated using (published and exists
    (select from public.organizations o where o.id = organization_id));
create policy visible_posts on public.posts for select
  to anon, authenticated using (published and exists
    (select from public.notices n where n.id = notice_id));

-- Invoker reads through the same RLS chain as direct API queries.
create view public.catalogue with (security_invoker = true) as
select p.*, n.organization_id, o.display_name, o.sector, n.reference,
       n.issued_on, n.first_seen_at, n.official_url,
       case
         when n.withdrawn or p.withdrawn then 'withdrawn'
         when p.closes_at_exclusive <= now() then 'expired'
         when p.closes_at_exclusive is null and p.review_due_at <= now() then 'review'
         when p.opens_at > now() then 'upcoming'
         else 'active'
       end as state
from public.posts p join public.notices n on n.id = p.notice_id
join public.organizations o on o.id = n.organization_id;

revoke all on public.organizations, public.notices, public.posts, public.catalogue
  from public, anon, authenticated;
grant select on public.organizations, public.notices, public.posts, public.catalogue
  to anon, authenticated;
