# Hire infrastructure feasibility • 30 December 2026

**Decision:** For the personal pilot, serve the UI on Vercel Hobby and use Supabase Free for Auth, Postgres, scheduling and lightweight authorized imports. Leave Render out of the initial deployment. A recurring free pilot is plausible. Guaranteed 24/7 operation, all 20 sources and unattended browser/OCR processing remain unproven.

This is a documentation and capacity study. No provider was provisioned, no spending settings changed and no live regional latency was measured. The inputs are the [GitHub Linux probe](cloud-feasibility.md), [browser study](phase-2.md) and [35-record replay](phase-2c.md). Results on GitHub cannot predict another provider's network access.

## Provider decision

| Platform | Use | Limits that drive the decision |
|---|---|---|
| Vercel Hobby | Static personal dashboard, user-initiated Supabase queries | Hobby is personal or noncommercial. Each cron runs at most daily with hour-level timing. Vercel excludes scrapers from fair use. Keep collection out of builds and functions. |
| Supabase Free | Auth, Postgres, Cron, small Edge Functions | 500 MB database per project, 1 GB object storage, 5 GB uncached egress, 500,000 function calls per month. Budget for other projects in the organization. Low activity over seven days can trigger pausing. |
| Supabase Edge Functions | Conditional HTTP and small feed parsing | 256 MB memory, 2 CPU seconds per worker and 150 seconds wall time on Free. No direct deployment of the existing Python/Chrome/Poppler/Tesseract pipeline. |
| Render Free | Optional future manual worker experiment | 0.1 CPU, 512 MB RAM, 750 hours shared across the workspace, 15-minute idle sleep, roughly a minute to wake, 5 GB Hobby outbound bandwidth. High service-initiated traffic can trigger suspension. Render advises against production on Free. |
| Render Cron | Exclude | Minimum $1 per month per service. |

Sources: [Vercel terms](https://vercel.com/legal/terms), [fair use](https://vercel.com/docs/limits/fair-use-guidelines), [cron](https://vercel.com/docs/cron-jobs/usage-and-pricing), [Supabase plans](https://supabase.com/pricing), [Edge limits](https://supabase.com/docs/guides/functions/limits), [pause policy](https://supabase.com/docs/guides/platform/going-into-prod), [Render Free](https://render.com/docs/free), [compute](https://render.com/docs/compute-plans), [bandwidth](https://render.com/docs/outbound-bandwidth), [cron pricing](https://render.com/docs/cronjobs).

## Source admission is the first dependency

Section 2.3 of the [Supabase acceptable use policy](https://supabase.com/aup) covers storage and processing of scraped datasets, including lack of explicit authorization and conflicts with terms or robots directives. Running collection elsewhere does not solve the storage issue. Keep the existing research JSON out of Supabase pending review. [CSIR's website policy](https://www.csir.res.in/en/website-policies) specifically requests prior permission for reproduction and attribution. Reproduction and automated access are separate questions.

For each source record the official interface, evidence of permission for collection and redistribution, scope, allowed interval, attribution, expiry and review date. Enable only permitted operations. Prefer licensed feeds, APIs, publisher submissions and authorized imports. Public visibility and successful requests alone do not establish permission. No source in the 20-site sample is marked cleared by this study.

## Minimum-latency design

1. Pick Mumbai for the database where available. Use one Supabase Cron SQL dispatcher per minute. A supported publisher push can bypass polling. The dashboard reads the shared catalogue independently of the scheduler.
2. Atomically lease due sources with SKIP LOCKED and a lease expiry. Spread work across ticks, enforce per-host limits and invoke a private Edge Function via pg_net only for due work. Use Vault for the scheduler secret. Set an explicit HTTP timeout above the worker's internal request budget. Recover expired leases on subsequent ticks. Test Mumbai using x-region: ap-south-1 and record the actual region.
3. Begin with one lightweight fetch per invocation. Send conditional requests where available. On 304 or unchanged normalized content, update health only. Limit response size and wall time. Respect Retry-After and back off on failures. A blocked page or empty parser output must never close all positions.
4. Commit normalized notices, revisions and an alert outbox together. Deduplicate by issuer, advertisement, post and event version across user profiles. Expose preliminary official links with unknown fields marked. Require review for ambiguous amendments. Withdrawals supersede dates. Apply expiry in queries in India time. Keep conditional deadlines.
5. Send relevant alerts immediately after commit and retry pending outbox entries from the next tick. The client reads updates via targeted Realtime subscriptions or refresh on focus. Enforce row-level security for candidate data. Keep resumes and personal records out of public logs.
6. Separate browser pages and heavy PDFs. IIT Delhi and NIELIT required rendering in Phase 2. IIT Delhi alone accounted for 21/35 sampled rows including the withdrawal. Without an authorized lightweight alternative, use a reviewed manual import and show incomplete coverage. No always-on browser or OCR worker is assumed. Keep GitHub Actions for software tests.

[Supabase Cron](https://supabase.com/docs/guides/cron) · [Scheduling and Vault](https://supabase.com/docs/guides/functions/schedule-functions) · [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net) · [regional execution](https://supabase.com/docs/guides/functions/regional-invocation)

## Capacity model

31 days = 44,640 minutes. For each source multiply 44,640 by the reciprocal of its interval in minutes. One invocation per check, no Edge invocation for the SQL tick. These are alternative scenarios.

| Polling plan | Checks/month | Share of 500k | Full HTML downloaded |
|---|---:|---:|---:|
| Seven sources, 5 / 15 / 60 min | 30,504 | 6.1% | 4.06 GB |
| Seven sources, 2 / 5 / 30 min | 81,840 | 16.4% | 10.61 GB |
| Seven sources, every minute | 312,480 | 62.5% | 52.21 GB |
| 20 sources, every five minutes | 178,560 | 35.7% | Unknown |
| 20 sources, every minute | 892,800 | 178.6% | Unknown |

The seven-source model uses the observed byte counts for C-DAC and IBPS (fast), CSIR, RBI, IIT Bombay and NTPC (medium), ONGC (slow). These are cost examples, not source permissions. Excludes retries, detail pages, PDF assets and alerts. Incoming HTML is different from [metered Supabase egress](https://supabase.com/docs/guides/platform/manage-your-usage/egress). Count database responses, function output, Realtime and other transmitted bytes separately. At 81,840 checks, 1 KB per response is about 82 MB but 50 KB is 4.09 GB. Return only small acknowledgments.

For 20 authorized sources, two every minute, eight every five and ten every 30 require **175,584 calls/month**. At 10% retries plus 20,000 extra calls for enrichment and notification, budget about 213,143 calls. An extra Edge dispatcher every minute adds 44,640. Avoid storing raw responses or repetitive success rows. At 1 KB per check, 175,584 checks generate about 176 MB before indexes. Retain latest state per source, changes and daily aggregates. Prune run history and pg_net responses. [Cron retention](https://supabase.com/docs/guides/cron/quickstart)

Assuming uniform publication within a healthy polling interval T, mean wait is T/2 and p95 is 0.95T. A one-minute source averages 30 seconds, p95 57 seconds. Five-minute polling averages 150 seconds, p95 285 seconds. Add scheduler drift, fetch, parse, commit and delivery. Missing publication timestamps limit measurements to last successful absence through first appearance. Measure notification dispatch separately from delivery.

## Zero-spend controls and validation

- Stay on Free/Hobby. Supabase documents [no charges on Free](https://supabase.com/docs/guides/platform/cost-control). Leave Render unused. Render can bill bandwidth overages with a payment method. Avoid paid cron, paid compute and artificial keep-alive traffic.
- Use conservative internal cutoffs at 400k monthly invocations, 4 GB uncached egress and 400 MB database, reduced by existing usage. Reserve headroom for user traffic and billing telemetry lag. Slow low-priority work at 60% consumption, pause optional work at 80%, and expose degraded status. Use counters plus provider dashboards. Limits can interrupt service.
- First run synthetic fixtures for new, unchanged, duplicate, failed, withdrawn and reopened notices. Test a killed worker and retry without duplicate alerts. Then pilot approved sources for seven days across time bands. Compare daily against publisher records. Record scheduled, started, fetched, committed, dispatched and received times. Track p95 delay, CPU/resource failures, cold starts, source refusals and daily quota deltas.
- Proposed acceptance: p95 under 90 seconds from publication to dispatch for minute-tier sources with trustworthy timestamps, no duplicate fixture alerts, no missed fixture withdrawals, and projected 31-day usage below internal caps. Test low-activity behavior separately. Free tiers provide no uptime guarantee for this design.
