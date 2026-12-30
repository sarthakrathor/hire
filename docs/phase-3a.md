# Phase 3A · Supabase Free pilot

## Evidence and boundaries

[Cloud CI](https://github.com/sarthakrathor/hire/actions/runs/52693377783) passed the PostgreSQL transaction and Deno HTTP checks. GitHub hosted the tests. The database test simulates pg_cron and pg_net, with ten synthetic requests, four revisions, five unchanged responses and one intentional 503. It checks rollback and retry, stale updates, expiry, withdrawal, reopening and event counts. The Deno service test independently checks HTTP 200, conditional 304, 503 and withdrawal. Neither test proves hosted network delivery.

[Signal checks](https://github.com/sarthakrathor/hire/actions/runs/52693478560) passed in CI with mock publication and client roles. Supabase confirmed the Free plan and a zero monthly price for a new project. [Authenticated workflow CI](https://github.com/sarthakrathor/hire/actions/runs/52694072672) passed with a mock Vault. No credentials are committed.

## Hosted results · 30 December 2026

[Measurements](../data/phase-3a.json) · [Infrastructure assumptions](production-infrastructure.md) · [Authenticated probes](../supabase/phase3a/probes.sql)

Hire ran in Mumbai on Supabase Free. Ten one-minute dispatches ran from 06:22 to 06:31 UTC. All ten responses reported ap-south-1. Offset from the minute boundary was 20–43 ms. Zero jobs or pending HTTP requests remained after completion.

- Four revisions yielded four events and four public synthetic signal rows. Open → withdrawn → expired by date → reopened. The final active view returned revision 4. Hosted rollback, stale-update, duplicate and expiry assertions passed.
- The first observer held its HTTP request open for about 95 seconds. Requests queued behind it. The collector marked step 1 failed at 48.927 seconds, although the request later returned 200. Step 2 recovered the initial record after 24.022 seconds. We woke and restarted the pilot network worker during diagnosis. The intentional step 3 failure returned 503. Step 4 applied withdrawal. Four 304s caused no writes to the event table.
- The replacement [observer](../supabase/functions/hire-phase3a-observer/index.ts) acknowledged with HTTP 202, then listened in the background. The withdrawal signal arrived 218 ms after insertion. That is one Edge client observation. Browser paint time and email or push delivery were outside the test.
- The eight collected 200/304 responses took 17.345 seconds p95 from dispatch to processing including the delayed recovery. Steps 4–10 took 0.114–4.945 seconds. The collector itself polls every five seconds. A publisher can add nearly a full polling interval before dispatch.
- An [outbound control](../supabase/functions/hire-phase3a-outbound/index.ts) fetched Hire's own public fixture in 276 ms, verified its content marker and received a conditional 304 by 278 ms. Actual recruiter access, permission and site-specific delays remain unverified.
- Thirteen function calls appeared in the pilot logs (10 fixtures, two observers and one outbound control). Eight fixture worker shutdown samples showed CPU time values of 13–17 and reported total memory up to 10,544,877 bytes. Worker shutdown readings cannot predict full-document processing or peak RSS. The Free quote was zero. Monthly usage is projected, not a billing statement.
- The performance advisor returned no lints. Security flagged pg_net extension metadata in public. It is non-relocatable on this project. Inspection found no extension-owned functions in public. Retain the warning for review before production. For a fresh project choose the extensions schema at installation where supported.
- All three JWT-verified synthetic functions remain deployed and idle. No production feed runs. Source rights, seven-day endurance, quota deltas and browser/OCR capacity remain open. Keep long-running listeners out of the request queue.

## Hosted run (operator)

Use a fresh dedicated Free project in Mumbai (ap-south-1). Confirm the organization has a free slot and sufficient unused quotas. Do not upgrade. Enable Cron and pg_net. Run each SQL file from the repository in the SQL editor as project administrator. Do not run mock.sql on Supabase.

1. Run [core.sql](../supabase/phase3a/core.sql) and [check.sql](../supabase/phase3a/check.sql). The latter rolls back.
2. Deploy [index.ts](../supabase/functions/hire-phase3a/index.ts) as hire-phase3a with gateway JWT verification enabled and a valid caller token on the Cron request. Store the project's enabled legacy anon JWT as hire_phase3a_anon in Vault before scheduling. Deploy the optional observer and outbound functions with JWT verification if testing those probes. It accepts GET for steps 1–10 and has no database calls or external fetches. Disable unused test endpoints before production. A production collector requires authenticated invocation.
3. Run [observe.sql](../supabase/phase3a/observe.sql). Subscribe from a connected Supabase JS client with its publishable key before starting. Only synthetic revision and timestamp are visible to clients. Record clock skew and disconnections.
4. Substitute the public 20-character project reference in [pilot.sql](../supabase/phase3a/pilot.sql) and execute once. The sender runs once per minute, the response collector every five seconds. Both unschedule themselves after completion or their time limits. A scheduler outage delays cleanup. The script is single-use in a fresh project.
5. After 13 minutes run the audit below. Verify both jobs are gone. If necessary stop them with the cleanup query. Remove the function and synthetic publication table after capturing results. Preserve private measurements for review.

```js
const channel = supabase.channel('hire-phase3a')
  .on('postgres_changes', {
    event: 'INSERT', schema: 'public', table: 'hire_phase3a_signal'
  }, ({new: row}) => console.log(row.revision, Date.now() - Date.parse(row.emitted_at)))
  .subscribe(console.log)
```

```sql
select step, sent_at, region, http_status, outcome, changed,
       sent_at - date_trunc('minute',sent_at) as tick_offset,
       processed_at - sent_at as observed_delay
from hire_pilot.requests order by step;
select count(*) as attempts,
       percentile_cont(0.95) within group (order by processed_at - sent_at)
         filter (where http_status in (200,304)) as p95_collection
from hire_pilot.requests;
select * from hire_pilot.events order by revision;
select * from hire_pilot.active;
select * from public.hire_phase3a_signal;
select jobname from cron.job where jobname in ('hire-phase3a-send','hire-phase3a-collect');
```

Expected HTTP sequence: 200, 304, 503, 200, 304, 200, 304, 200, 304, 304. The final active revision should be 4. For a continuously connected browser expect four unique client messages, no stale replay and recovery at step 4. Match execution region to ap-south-1 and inspect the Edge logs for compute and memory. SQL delay includes the collector interval and excludes publication-to-poll waiting. The fixture handler timing header is not a CPU meter.

```sql
-- Emergency stop, scoped to these two jobs.
select cron.unschedule(jobid) from cron.job
where jobname in ('hire-phase3a-send','hire-phase3a-collect');
```

The schedule initiates up to ten Edge requests. A one-minute continuous equivalent with one request per tick is 44,640 invocations per 31 days, plus retries and other work. Compare metered usage against the [capacity model](production-infrastructure.md). Keep real deployments disabled until per-source access and storage permissions are confirmed. Validate real source networking separately from this database-to-Edge round trip. A fixture GET does not measure outbound publisher latency, OCR or dashboard rendering.

[Supabase Cron](https://supabase.com/docs/guides/cron) · [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net) · [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes) · [Free limits](https://supabase.com/pricing)
