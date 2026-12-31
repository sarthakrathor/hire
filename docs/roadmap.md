# Implementation plan

[Documentation](README.md) · [Architecture](architecture.md) · [Database](database.md)

Phases 1–3C are research. [Phase 4 database work](phase-4.md) passed CI and hosted verification. Source permission remains open in parallel. [Phase 5](phase-5.md) is deployed on Vercel Hobby and smoke-tested. [Open the synthetic dashboard](https://hire-five-eta.vercel.app). Remaining integration tests are listed in the Phase 5 report. Advance on evidence. Keep every integration disabled by default and require a free path for testing, operation and recovery.

## 4 · Foundation and source permission

**First pull request** — Add a reproducible migration for organizations, notices, posts and read policies, a clearly synthetic fixture set and SQL assertions. Run against disposable Postgres with Supabase support on a standard public GitHub runner. Use no live credentials. Include a multiple-role notice, duplicate, extension, withdrawal, missing cutoff, upcoming opening and walk-in. Verify deterministic active results at a fixed clock and forbid anonymous writes. Record the CI run and update the docs index.

**Parallel source work** — Prioritize a written NCS partner inquiry for feed rights and publishing delays, then individual publishers. Require owner approval before outreach. Record the permitted fields, attribution, frequency, terms, expiry and deletion process. Test one approved channel before expanding. This track can block live launch independently of development.

**Exit** — Clean installation and migration rerun checks pass, fixtures stay out of production, and the operator can identify every disabled source. Review existing pilot extensions and grants before any hosted migration.

## 5 · Browsable demo

Build the static client and catalogue query. Add Explore filters, deterministic pagination, freshness labels, details, verified application routes and expiry handling. Use synthetic destinations in preview. Deploy a preview only with a free eligible account and isolated test data.

**Exit** — Desktop and mobile tests cover unknown fields, amended deadlines, safe redirects and disabled Apply. No synthetic result is presented as a real vacancy. Verify the client bundle contains no secret.

## 6 · Accounts and matching

[Personal beta deployed](phase-6.md). Auth, profile matching and private PDF operations are enabled. The beta uses authenticated downloads without signed links. Keep real candidate onboarding gated on email delivery, a full private restore drill and file validation. Notice follows are deferred to live catalogue integration.

Configure Supabase Auth with a supported free sign-in flow. Verify callback allowlists, signup limits and recovery before invitations. Implement profiles, optional private PDF storage, shared matching logic, ranking explanations, follow and deletion. Defer uploads if secure validation or private backup cannot fit the free envelope.

**Exit** — Two test accounts each save three independent SE, FDE and DE profiles. Switching takes one click. Combined results preserve reasons without duplicates. Test direct API and Storage isolation, profile edits, deletion and expired signed URLs. Record a successful private restore rehearsal before real candidate data.

## 7 · Discovery and alerts

[Phase 7 synthetic implementation](phase-7.md) runs in Postgres with a bounded, on-demand schedule. Database transaction locks replace external leases for this input. HTTP response classification has fixture coverage. Live collection, network retries, lease expiry and latency against publishers remain Phase 8 admission work.

Build disabled source schedules, budget reservations, short workers, versioned writes, outbox recovery and the private inbox. Run bounded synthetic tests first. Exercise 304, 429, timeout, invalid redirects, parser drift, duplicate workers, expired leases, corrections and disconnects. Verify stopped schedules after tests.

**Exit** — One durable alert per owner and event across retries and overlapping profiles. Edits produce no historical flood. A withdrawn post cannot be applied to. Simulated quota exhaustion stops work. Record request volume, bytes, database growth, queue age and p50/p95 times with sample sizes and failures.

## 8 · One-source personal beta

[Admission review](phase-8.md) completed for ISRO. A manual, attributed reference is deployed. Recurring monitoring and the seven-day trial remain blocked on verified source rights. The [permission inquiry](isro-inquiry.md) is unsent.

Requires phases 4–7 and documented authorization. Deploy reviewed migrations, workers and client in that order. Enable only the approved source at its permitted cadence. Compare against a manually verified reference set for at least seven days. Extend the trial until it includes real changes or report insufficient observations. Label all coverage gaps.

**Exit** — Reconcile every sampled notice and correction. Resolve any missed withdrawals, incorrect destinations or account leaks before expansion. Compare latency with the [priority target](architecture.md), distinguish upstream delay, and project a 31-day budget including failures. Rehearse pause, replay and rollback. No authorization means the product remains a demo.

## 9 · Controlled expansion

Add one approved source at a time with regression fixtures and a fresh budget forecast. Measure incremental unique coverage per request. Admit additional users only after hosting eligibility, deletion, backup, Auth limits and private storage capacity are confirmed. Consider opt-in web push after measuring inbox reliability. Defer Render and paid dependencies.

## Release rules

Each PR includes tests, updated documentation, remaining risks and a rollback path. Keep preview and production secrets separate. Before release retain a compatible previous build, verify quota headroom and confirm the kill switch. On incidents disable the affected source or worker, hide suspect records, revert the affected build, reconcile missed changes and resume with a bounded run. Record incident evidence without personal data.
