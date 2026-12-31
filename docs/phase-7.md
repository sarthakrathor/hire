# Phase 7 · Automated synthetic discovery and private notifications

[Open Hire](https://hire-five-eta.vercel.app) · [Account setup](phase-6.md) · [Architecture](architecture.md) · [Plan](roadmap.md)

## Test it yourself

Sign in and save a search. An empty search with no filters or experience limit matches all three simulated jobs. Open **Notifications**, choose the profiles that should receive alerts and select **Start discovery demo**. The run is optional, limited to one per account and continues if the tab closes. Alerts default to enabled for saved profiles. Switching them off leaves the profile available for manual searches.

| Stage | What changes |
| --- | --- |
| 1 | Software Engineer, Data Engineer and Field Deployment Engineer appear as SIM-201 through SIM-203. |
| 2 | The Software Engineer cutoff moves from seven to fourteen days after the start date. |
| 3 | Data Engineer is withdrawn and disappears from active results. Old links report unavailability. |

All three jobs are fictional and separate from the initial 12 fixtures. An enabled unfiltered profile receives five alerts. An SE profile with only Software Engineer as its query receives two. Overlapping profiles share one inbox entry per event. Select an alert to mark it read and open the latest job state. Mark all as read is account-specific. There are no email, SMS or operating-system push notifications.

## How the worker operates

The account can insert only its own run request, and must have an enabled profile. A fixed, privileged trigger starts one shared Supabase Cron job named `hire-demo-7` at 15-second intervals. No user-supplied SQL, URLs, network calls, uploads or service keys are involved. The worker reads due rows under a transaction lock, reserves a check, emits versioned job snapshots and updates the run. A successful run takes three ticks. Failed source steps retry after 30 seconds up to three attempts. Stage writes roll back together on error. A watchdog stops stalled work after five minutes on the next successful tick. Empty queues remove the schedule.

The worker uses short PostgreSQL transactions instead of external leases. Disconnects release locks. A unique owner/job/version key prevents repeated captures. Pending events form the outbox. A bounded batch claims rows with SKIP LOCKED. Notifications and acknowledgement commit together. A unique owner/event key prevents duplicate inbox delivery. Dispatch ignores superseded versions and old events predating profile changes. Corrections can also reach earlier recipients while at least one profile remains enabled. Stored match names reflect the time of dispatch.

Matching checks keywords, exact filters, IST days remaining and candidate experience. Skills influence client ranking only. The [inbox](../web/Inbox.tsx) reads the current account through RLS. Realtime changes trigger a fresh read. The client also refreshes on reconnect, focus, inbox open and every 15 seconds during a queued run, with a bounded fallback timer. The app uses authenticated reads to resolve the current job, including after a withdrawal. No notification includes a CV.

## Boundaries and operations

The [registry](../data/source-registry.json) has 20 unapproved research targets. Each is disabled in Postgres with a constraint preventing activation. There is no deployed HTTP collector. SQL tests exercise the response classification contract for 304, 429, timeout, redirects and unexpected payloads. These are simulated outcomes. Real source latency, retry headers, parsing and coverage remain unverified until Phase 8.

The synthetic budget is 200 checks total across the beta, with no automatic reset. Fifty accounts using three normal ticks each leave 50 checks for retries. This cap is independent of shared provider usage. No Vercel functions, paid runners, external message providers or additional Supabase projects are needed. Monitor [Supabase usage](https://supabase.com/pricing) before expansion.

Operators can disable the synthetic budget and unschedule only hire-demo-7. Review queued runs, errors, budget and pending events before re-enabling. A paused or failed run requires operator review. Replay pending events with hire_internal.dispatch_events() under an admin transaction. For an outage, restore the previous Vercel build and disable the request grant as well. Keep records for troubleshooting without exporting private data. Remove account-owned rows by cascade on authorized account deletion.

## Release evidence · 31 December 2026 UTC

- The [hosted migration](../supabase/migrations/20261231165835_hire_synthetic_discovery_inbox.sql) matches Mumbai history version 20261231165835 exactly. All three new tables have RLS. Anonymous notification reads and client edits to match names are denied. Two tables were added to the Realtime publication. The 20 external sources remained disabled.
- The database size snapshots before and after installation were 12,809,907 and 13,022,899 bytes. These whole-project measurements include other database activity. A single hosted empty-queue Cron execution took 5.477 ms. It removed itself with zero active jobs, zero pending events and zero synthetic checks charged to the internal budget. No hosted user data was created.
- [Database and isolation tests](https://github.com/sarthakrathor/hire/actions/runs/53003596981) verified repeated captures, outbox replay, a correction after matching changed, budget exhaustion, cross-account denial and a real three-tick Cron run on disposable Supabase. Five events used 2,230 bytes as serialized event JSON. The median and nearest-rank p95 from event insertion to dispatch were both 2 ms at millisecond resolution, with no pending events. These times exclude polling, network and browser delivery. There were zero external recruitment requests.
- [Guest regression tests](https://github.com/sarthakrathor/hire/actions/runs/53004119973) passed. Vercel reported a successful [release](https://vercel.com/sarthakrathor/hire/9Bv4sjYodJCE7CniiSySiYHVQ8DF). Reloading the public dashboard showed 12 synthetic opportunities and no private inbox. Signed-in tests use isolated accounts rather than the owner's production mailbox.
- Earlier attempts caught a SQL quoting error before migration and a timing issue while waiting for a profile preference update. The switch now shows pending intent while the server confirms the preference.

Reproduce with [Account isolation](../.github/workflows/accounts.yml). See the [SQL assertions](../tests/discovery.sql), [two-account API checks](../tests/discovery.mjs) and [mobile browser scenario](../tests/workspace.spec.ts).

### Final end-to-end run

[Run 53006402414](https://github.com/sarthakrathor/hire/actions/runs/53006402414) passed with Realtime enabled. The API scenario produced five events, 2,229 serialized bytes, zero undelivered records and 3 ms median and p95 insertion-to-dispatch across five observations. The three relations occupied 147,456 allocated bytes before and after the small run, reusing available pages. This does not imply zero per-event storage cost.

The separate 390 px Chromium scenario passed in 51.4 seconds including login, profiles, three scheduled stages, a reload and private file checks. Muting FDE left four alerts. Opening the withdrawal reduced unread to three, blocked the application preview and marking all read cleared the counter. The schedule was absent at the end. The fallback refresh was enabled, so this run does not isolate websocket-only latency.
