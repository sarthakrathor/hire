# Database design

[Design index](README.md) · [Architecture](architecture.md) · [Delivery gates](roadmap.md)

Target schema for Supabase Postgres. See [Phase 4](phase-4.md) for the installed subset and verification results. Implement through reviewed migrations. The Phase 3A experiments stay isolated. Never import historical pilot listings as live records.

## Relationships

```mermaid
erDiagram
  ORGANIZATION ||--o{ NOTICE : issues
  SOURCE ||--o{ SOURCE_ITEM : reports
  NOTICE ||--o{ SOURCE_ITEM : reconciles
  NOTICE ||--|{ POST : contains
  POST ||--|{ REVISION : records
  REVISION ||--o| EVENT : emits
  EVENT ||--o{ ALERT : generates
  USER ||--o{ ALERT : receives
  USER ||--o{ PROFILE : saves
  USER ||--o{ CV : owns
  CV o|--o{ PROFILE : selects
  USER ||--o{ FOLLOW : creates
  NOTICE ||--o{ FOLLOW : watched
```

Use UUID primary keys, timestamptz in UTC for instants, date for calendar-only evidence and text with check constraints for bounded states. All mutable rows have created_at and updated_at. All referenced IDs below are foreign keys unless specifically described as external identifiers. Null means unknown. Preserve zero experience and zero vacancies distinctly.

## Internal schema

Keep private outside the Data API. Deny access to anon and authenticated by default.

| Relation | Required design |
| --- | --- |
| sources | Unique slug, approved origin, allowed paths and application hosts, connector version, permission state (pending, approved, revoked), evidence reference, use and retention limits, review_by, minimum interval, enabled default false. Enforce approved state and unexpired review at claim and publication. |
| source_organizations | Composite key (source_id, organization_id) permits a partner feed to cover multiple employers. |
| schedules | One per source_id. next_due_at, lease_until, claim_token, last_success_at, consecutive_failures, ETag and Last-Modified. Index next_due_at. Reserve quota in the same transaction as claim. |
| budgets | Key (period, metric), reserved, consumed, internal_limit. Lock before increment, account for other project use, reconcile with provider totals. |
| runs | source_id, unique claim_token, start, finish, outcome, response code, bytes, duration, parse counts and sanitized error category. Index (source_id, started_at desc). |
| source_items | Unique (source_id, external_key), notice_id nullable until resolved, canonical URL, first_seen_at, last_seen_at, content hash, parser version and permitted evidence locator. Quarantine ambiguity with a reason. No permanent page or PDF archive. |
| revisions | Unique (post_id, version), source_item_id, observed_at, material hash, changed fields, permitted normalized facts and evidence references. Keep successive versions even when a value reverts. |
| events | Unique revision_id, kind, created_at, available_at, lease token and expiry, recipient cursor, attempts, completed_at and error category. Partial index on available_at for incomplete rows. |

## Catalogue

Expose public schema tables through explicit grants and RLS. Only trusted writers change the catalogue.

- **organizations** holds unique slug, display name, aliases and sector.
- **notices** holds organization_id, original reference, normalized reference, recruitment cycle, official URL, issued_on, first_seen_at and publication state. Unique (organization_id, cycle, normalized_reference) when both identifying values exist. Resolve uncertain identities manually. Never merge by title alone.
- **posts** holds notice_id and a stable post_key unique within that notice. Store title, role family, employment type, locations, skills, degree and discipline codes, minimum experience months, vacancies, compensation min/max, currency and pay period, GATE requirement, structured conditions, evidence locator, mode, verified destination, opens_at, closes_at_exclusive, cutoff precision, original date text, timezone, review_due_at, publication state, current version and verified_at. Enforce nonnegative counts, ordered ranges and valid windows. One independently actionable role/window per row. Expand shared dates across affected posts transactionally and preserve explicit overrides. Separate walk-in sessions when attendance dates differ.
- **catalogue** is a security-invoker view joining published notices and posts with organizations. Underlying select policies enforce visibility even for direct API reads. Keep unapproved fields and raw destinations private. Only expose verified public links where reuse permits. Recheck current activity and destination on redirect. Withdrawn rows can retain a minimal public status when allowed.

Calculate effective state on read with withdrawal first, then expiry, then upcoming, then active. An inclusive Indian date of 15 July ends at 00:00 Asia/Kolkata on 16 July. Preserve an explicit instant as supplied. Unknown dates need review and a finite review_due_at before publication. Suppress stale unknown windows and disable uncertain Apply actions. Cache refresh on deadline, focus and reconnection. Missing rows in a failed fetch never close a notice.

Use a stored tsvector with a GIN index for title and keywords, GIN for frequently filtered code arrays and B-tree indexes for notice_id, (organization_id, issued_on), closes_at_exclusive and (first_seen_at desc, id desc) on notices. Index post discovery order separately using posts.created_at and id. Use keyset pagination with deterministic ties. Keep time comparisons in the query. Check plans with representative fixtures before adding more indexes.

## Candidate data

**Deployed subset.** The [Phase 6 beta](phase-6.md) uses search_profiles and a private file per immutable account slot. The following normalized CV, follow and alert relations describe the longer-term design. Use the [actual migration](../supabase/migrations/20261231162422_hire_profiles_private_cvs.sql) for current API fields and grants.

Every owner_id references auth.users(id) on delete cascade. Index owner paths. Enforce owner_id = (select auth.uid()) for authenticated reads, updates and deletes and WITH CHECK for inserts and updates. Never trust an account ID from a request body. Enable RLS in the same migration that creates each exposed table.

| Relation | Fields and invariants |
| --- | --- |
| cvs | owner_id, unique object_path, display name, size_bytes and media type. Unique (owner_id, id). Private bucket, generated owner UUID prefix, PDF only, initial 2 MB cap per object. Validate ownership and enforce account and total quotas before upload. |
| profiles | owner_id, name, skills, experience_months, filters jsonb, filter_version, cv_id nullable, alerts_enabled and alerts_since. Unique (owner_id, lower(name)) via expression index. Composite FK (owner_id, cv_id) to cvs. Clear selections before deleting a CV. |
| follows | Primary key (owner_id, notice_id), created_at. Add reverse notice index for fan-out. |
| alerts | owner_id, event_id, post_id, kind, matched profile IDs, created_at and read_at. Unique (owner_id, event_id). Index (owner_id, created_at desc, id desc). Only workers insert. Grant owners select and a restricted mark-read operation. |

Storage policies restrict bucket and path prefix to the signed-in owner. Use short-lived signed reads. Keep files out of public builds, analytics and alerts. Delete objects before account removal, retry failed cleanup and reconcile orphan uploads. Revoke access during deletion. Never put a service key in a browser. Restrict privileged functions to named roles, fully qualify objects and pin search_path.

Example profile filter payload, version 1

```json
{
  "required": {"roleFamilies": ["software_engineering"], "modes": ["online"]},
  "preferred": {"locations": ["IN-KA"], "skills": ["typescript", "postgresql"]},
  "includeUnknown": true
}
```

Validate allowed keys, types, array lengths and code dictionaries in the database and client. OR within a category and AND across required categories. Use the same parameterized query for Explore, profile results and worker matching. Return reasons, unknowns and preference matches. Rank by matched preferences then newest first. Keep each profile independent. Combine by post ID only after evaluation. Avoid persisting a candidate-by-post matrix.

## Phase 7 deployed relations

[Migration](../supabase/migrations/20261231165835_hire_synthetic_discovery_inbox.sql) · [Runtime and limits](phase-7.md)

- search_profiles.alerts_enabled is editable by the profile owner. The beta uses updated_at as the alert cutoff.
- discovery_runs holds a single account-owned request and scheduler progress. Only owner_id can be supplied by clients.
- discovery_events stores synthetic revisions and acts as an outbox. Its key is owner_id, job_key and version. The latest revision wins on dashboard refresh.
- notifications links owner_id and event_id with a composite foreign key. Only is_read can be changed by the owner. Realtime publishes notifications and run progress under RLS.
- hire_internal.discovery_budget contains one synthetic allowance and 20 disabled external sources. Worker functions and budget data have no browser grants. No event writes target the shared production catalogue.

## Write and recovery protocol

1. Check the lease token and authorization inside the transaction. Resolve source identity and lock the canonical post. Reject stale responses and quarantine conflicting evidence.
2. Update observation time on unchanged data. For a material change write the post, increment version, append revision and enqueue one event atomically. Choose cancellation over other simultaneous changes and include the full change set.
3. Claim events in small batches with SKIP LOCKED. Evaluate enabled profiles with alerts_since no later than the event. Reset this timestamp on edits or reactivation. Merge matching owners with relevant followers and prior recipients for corrections. Suppress obsolete new-match events after withdrawal. Insert alerts with conflict handling and advance the cursor in one transaction. Retry with backoff, quarantine repeated failures and expose queue age.
4. Subscribe only to owner-visible alerts. On reconnect fetch missed rows using the ordered cursor. Re-read current post state when opening any alert.

Initial retention targets are 14 days for run logs and 90 days for alerts, subject to shorter source limits. Remove dependent alerts before expired events, then unreferenced revisions and evidence. Keep current facts only while permitted. On revocation immediately unpublish affected records and apply deletion requirements. Test cleanup against foreign keys and budget pressure.

## Migration order and verification

Create private schema and grants, catalogue and RLS, source records and revisions, owner tables and Storage policies, then search, event processing and disabled schedules. Test clean creation and upgrade from the pilot project without touching pilot objects. Exercise anonymous access, two users guessing IDs, cross-owner CV attachment, expired links, concurrent claims, amendment replay, account deletion, quota exhaustion and a restore into an isolated environment. Require evidence before enabling real accounts.
