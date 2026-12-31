# Production architecture

[Documentation](README.md) · [Database](database.md) · [Delivery plan](roadmap.md)

**Decision, 30 December 2026.** Build a personal, noncommercial pilot for Indian public-sector job discovery. Support independent accounts from the first migration. A candidate can browse all published opportunities without a CV, save separate searches such as software engineering, forward deployed engineering and data engineering, and get timely change alerts. The employer owns submission and follow-up. Application tracking, automated submission, payments and interview management are outside scope.

## System boundaries

```mermaid
flowchart TD
    U[Candidate] --> Web[React and TypeScript on Vercel Hobby]
    Web --> Auth[Supabase Auth]
    Web --> API[PostgREST and scoped database functions]
    Web --> Files[Private CV bucket]
    API --> DB[(Postgres in Mumbai)]
    Cron[Supabase Cron] --> Claim[Claim due work]
    Claim --> Worker[Supabase Edge Function]
    Worker --> Feed[Approved publisher interface]
    Worker --> Apply[Transactional ingestion]
    Apply --> DB
    DB --> Outbox[Committed change events]
    Outbox --> Match[Match affected profiles]
    Match --> Inbox[Private in-app alerts]
    Inbox --> Web
    Web --> Site[Official application or instructions]
```

| Component | Selected design | Reason |
|---|---|---|
| Browser app | React, Vite and TypeScript. Static build on Vercel Hobby. Supabase JS client. | One deployable UI. Filters work against indexed records immediately. Collection runs independently of browser sessions. |
| Backend | One Supabase Free project in Mumbai. Auth, PostgreSQL, Storage, Cron and Realtime. Deno TypeScript Edge Functions for short network tasks. | Database transactions handle deduplication and permissions. No standalone API server at launch. |
| Search | PostgreSQL full-text search with the simple configuration, normalized tags, aliases and typed filters. | Deterministic explanations, no model calls. Review ranking before introducing embeddings. |
| Delivery | Durable in-app inbox plus Realtime notifications while connected. Re-fetch from the inbox after reconnect or focus. | Alerts survive missed socket events. Opt-in browser push is a later release subject to delivery tests and quotas. |
| Development | GitHub is authoritative. Use browser editing and standard public Linux runners for tests. Review changes through pull requests. | No local install or paid workspace required. GitHub Actions is reserved for software lifecycle tasks. |

Vercel handles the personal UI only. Its [fair use rules](https://vercel.com/docs/limits/fair-use-guidelines) exclude scraping and [Hobby terms](https://vercel.com/legal/terms) constrain use. Revisit hosting before commercial distribution. Render is deferred due to idle sleep and resource limits. Exclude hosted browser automation, OCR workers, paid search, paid model calls, paid cron and external messaging providers from the launch dependency list. [Hosting comparison](production-infrastructure.md)

## Candidate experience

For deployed behavior, see [Phase 6](phase-6.md). Email links are limited to project team members. The beta has private one-per-profile PDFs and synthetic job matching. The remaining design describes the production target.

- **Explore:** Show every active published post by default, including manually reviewed entries with missing optional facts. Allow text, employer, sector, location, degree, discipline, experience, pay, mode, GATE, freshness and deadline filters. Include unknown values explicitly. Sort by discovery, publication or cutoff. Save the current filters as a new profile.
- **My matches:** One click runs any profile. All profiles combines results by post and lists matching profile names. Each profile owns its filter values, relevant experience, skills, optional CV selection and alert switch. Pause stops alerts. Editing a profile recalculates results immediately without replaying historical alerts.
- **Eligibility:** Evaluate explicit requirements with three outcomes (appears eligible, requires verification, explicit conflict). Missing degree equivalence, conditional exceptions or unknown cutoffs require review. Display the relevant source text reference. Hard exclusions apply only to supported conflicts, preferences affect rank. A CV is optional private storage at launch. Matching uses user-confirmed structured inputs.
- **Detail:** Show application window, compensation basis, vacancies, verified official references and last checked time. Display only supported actions for online, email, postal or walk-in recruitment. Allowlist publisher-approved application hosts per source and validate every redirect. Suppress invalid destinations. List upcoming, expired and withdrawn entries separately. Hide Apply immediately on withdrawal or expiry.
- **Alerts:** New match, changed criteria, revised date, reopened and cancelled. A single event generates one account alert even when several profiles match. Follow is an optional public-notice subscription. No candidate-specific recruitment status is collected.

## Source admission and processing

**Current implementation** — The [Phase 7 demo](phase-7.md) uses a private synthetic Postgres adapter. The timer starts on request and stops on drain. The HTTP architecture below is reserved for approved sources. No live connectors are enabled.

The [registry](../data/source-registry.json) contains 20 research targets. All start disabled. [Alternative channels](phase-3c.md) yielded no verified ₹0 redistribution feed. Synthetic data is the first working catalogue. Clearly label it and isolate it from real search results. Do not load historical research extracts into Supabase by default.

1. An operator records evidence for automated retrieval, storage, display, attribution, links, permitted paths and polling frequency. Review [Supabase's policy](https://supabase.com/aup). Expired or revoked authorization stops collection and triggers review of retained data. Production only reads approved source IDs. Block arbitrary user-supplied fetch URLs.
2. One SQL job wakes each minute. Claim due rows atomically using row locks, bounded leases and a random claim token. Stagger hosts. Submit short authenticated work through pg_net only for due rows. Keep credentials in Vault. Check region and authenticate the worker separately from candidate sessions.
3. Fetch with time and size limits. Respect publisher rate limits, Retry-After, validators and host allowlists. Use a normalized content fingerprint when validators are absent. A 304 updates health. Persist new validators only with accepted results or a durable review item. Empty templates, challenges and parse failures retain previous records and surface stale coverage.
4. Parse advertisements, posts, windows, application routes and revisions. Prefer stable publisher identifiers. Use [transaction rules](database.md) to persist changes and outbox events together. Review uncertain joins, withdrawn documents, unsupported formats and conflicting deadlines. An authorized manual import can supply reviewed facts. Do not infer cancellation from disappearance.
5. Process changes promptly in bounded batches. Recover unacknowledged work after lease expiry. Re-evaluate exclusions after amendments and preserve alerts for affected followers or previous recipients. Prevent duplicate alerts at the database boundary.
6. Long-running listeners belong outside the collection queue. The [Mumbai pilot](phase-3a.md) observed a queue delay with a blocking listener. The five-second experimental collector and synthetic functions are test fixtures. Production uses a short worker that writes back before acknowledging completion.

## Cost and reliability envelope

Use the Free organization and standard public CI runners. No automatic upgrades. The deployment owner checks shared usage, free quotas and current provider terms before enabling a release. [Supabase pricing](https://supabase.com/pricing) · [GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)

| Resource | Planning allowance | Internal ceiling |
|---|---:|---:|
| Edge invocations per month | 500,000 | 400,000 |
| Database | 500 MB | 400 MB |
| Uncached egress per month | 5 GB | 4 GB |
| File storage | 1 GB | 800 MB |

Subtract other projects' usage where quotas are shared. At 60% of allowance slow discretionary checks. At 80% pause optional work, alert the operator and preserve account access. Fail closed on new work that would exceed the remaining internal budget. Track build, Auth and Realtime usage separately. Project pausing, throttling and interruptions remain possible.

A 31-day example with two 1-minute, eight 5-minute and ten 30-minute sources costs 175,584 invocations at one per check. Allowing 10% retries plus 20,000 extra calls yields 213,143. This is a scenario, not the enabled schedule. One permitted shared feed is preferable when it delivers comparable freshness and recall.

Measure publisher time, upstream availability, first detection, commit, dispatch and receipt separately. A one-minute interval gives a modelled 30-second mean polling wait after visibility. Target p95 under 90 seconds publication to dispatch only for priority feeds with reliable source timestamps. Otherwise report detection-to-dispatch and the observed publication interval. Report missed or delayed checks alongside latency.

## Deployment and operations

Use GitHub pull requests, synthetic CI, a reviewed forward migration, authenticated worker deployment, then frontend deployment. Keep sources paused until smoke tests pass. Vercel previews use fixtures. Production browser configuration contains only a project URL and publishable key. Never place privileged keys, CVs, tokens or user data in Git, static assets or logs.

An operator can pause a source or all workers, inspect delayed leases and failed events, replay idempotently and resume in small batches. Track source freshness, last successful parse, processing errors, queue age, duplicates, material changes and quota usage. For failed releases, pause writers, revert the app and function versions, then repair data with a reviewed forward migration. Require a tested private backup and restore process before retaining real candidate data. Keep schema changes backward compatible until old readers are retired.
