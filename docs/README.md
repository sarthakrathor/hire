# Hire documentation

[Repository overview](../README.md)

## Current baseline

[Phase 4](phase-4.md) is installed on Supabase Free. The [Phase 5 dashboard](phase-5.md) uses isolated fictional listings. [Phase 6](phase-6.md) adds private profiles and CVs on the deployed site. [Phase 7](phase-7.md) adds a self-stopping discovery demo with private notifications. [Phase 8](phase-8.md) separates manual official links from simulated results. The hosted experiments do not constitute a production service. Zero of 20 research targets have verified free automated publication rights in the recorded studies. All remain disabled. Recheck permissions and quotas before activation.

| Decision | Reference |
| --- | --- |
| Personal deployment, shared catalogue, free infrastructure, collection and latency budgets | [Production architecture](architecture.md) |
| Ownership, source evidence, post lifecycle, matching, RLS and migrations | [Database design](database.md) |
| First pull request, tests, release gates and rollback | [Implementation plan](roadmap.md) |

Candidates can browse all active vacancies or use several saved searches. They complete applications and track personal progress with the recruiting organization. Hire handles discovery and public notice changes only.

## Evidence in chronological order

| Study | Interpretation and artifacts |
| --- | --- |
| [Cloud feasibility](cloud-feasibility.md) | Initial GitHub runner checks. Connectivity alone cannot establish coverage or permission. |
| [Phase 2A/B](phase-2.md) | Discovery experiments on ten sources. Preserve the report as input to the historical extraction workflow. |
| [Phase 2C](phase-2c.md) | [Structured sample](../data/phase-2c.json) of 35 historical notices. One withdrawal and extraction gaps limit use as ground truth. |
| [Infrastructure comparison](production-infrastructure.md) | Earlier hosting alternatives. Use the current architecture for decisions. |
| [Phase 3A](phase-3a.md) | [Mumbai experiment](../data/phase-3a.json) with bounded synthetic checks. Schedules stopped at the end of testing. |
| [Phase 3B](phase-3b.md) | [Source registry](../data/source-registry.json) covering 20 targets. Robots responses are technical evidence only. |
| [Phase 3C](phase-3c.md) | [Alternative channels](../data/phase-3c.json) and remaining permission gaps. |
| [Phase 4](phase-4.md) | Catalogue migration, CI results and hosted access checks. |
| [Phase 5](phase-5.md) | [Open the synthetic dashboard](https://hire-five-eta.vercel.app) · Live checks and Vercel settings. |
| [Phase 6](phase-6.md) | Auth delivery limits, profile matching, private CVs, isolation tests and recovery. |
| [Phase 7](phase-7.md) | Automated synthetic changes, inbox, quota controls and shutdown evidence. |
| [Phase 8](phase-8.md) | ISRO reference, [evidence](../data/phase-8.json) and [unsent draft](isro-inquiry.md). |

## Repository practices

- GitHub main holds reviewed code and documentation. Use browser-based edits and cloud CI. Keep root Python experiments, workflow paths and historical data stable for reproducibility. Do not schedule legacy probes or rerun live collection without approval.
- Put new UI code in `web/`, production migrations in `supabase/migrations/`, workers in `supabase/functions/` and synthetic fixtures in `tests/fixtures/`. Reserve `supabase/phase3a/` for pilot SQL. These conventions apply as implementation lands.
- Keep durable explanations and operational instructions in `docs/`. Link machine-readable public evidence from here. Never commit credentials, private authorization correspondence, CVs, user rows, database dumps or unreviewed source payloads.
- Update the relevant design and tests with each change. Record phase results, date, run link, measured limits and open issues. Refresh this index and the root status at each milestone. Keep historical reports intact and flag superseded decisions here.
- Before merging, check relative links, verify CI costs and review any workflow triggers. Before deployment confirm the Supabase project, allowed Vercel usage and current provider limits. No automatic upgrades.
