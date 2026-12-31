# Phase 4 · Catalogue foundation

30 December 2026 UTC · [Index](README.md) · [Database design](database.md) · [Next milestone](roadmap.md)

## Outcome

Applied [20261230113223_hire_catalogue_foundation.sql](../supabase/migrations/20261230113223_hire_catalogue_foundation.sql) to the existing Supabase Free project in Mumbai after [isolated validation](https://github.com/sarthakrathor/hire/actions/runs/52741059353). Compared the migration history statement with the committed file and verified exact equality. The temporary candidate was removed. [Final workflow run](https://github.com/sarthakrathor/hire/actions/runs/52741177175) passed against the timestamped migration.

| Hosted check | Observed |
| --- | --- |
| Organizations, notices, posts, catalogue rows | 0 each |
| Row-level security | Enabled on all three tables |
| Catalogue view | security_invoker enabled |
| anon and authenticated | SELECT only across all four relations |
| Active cron jobs | 0 |
| Database size before and after | 12,441,267 and 12,637,875 bytes, whole database snapshots |

Publication defaults to false at every level. Client roles can read published history including expired and withdrawn records. Filter catalogue by state = 'active' for Explore. Use state for withdrawal precedence even when the notice alone was cancelled. An unknown cutoff can remain visible until review falls due. Never infer that Apply is available from state alone. Official URLs are public references only. Verified redirect handling, automated ingestion, private account data, search indexes and alerts remain future work. Writers must set updated_at and version explicitly.

## Reproduction and scope

Run [Catalogue foundation](../.github/workflows/catalogue.yml) in GitHub Actions using Run workflow. It also runs for relevant pushes and pull requests. The first workflow configuration failed before tests. Explicit paths and a fixed service port resolved startup. A standard public Linux runner starts disposable PostgreSQL 17, creates two client roles and grants permissive defaults to verify the migration narrows them. No project credentials, external collection, paid runners, persistent artifacts or hosted test data are required.

Each run creates two fresh databases and applies the ordered migrations once per database. The [rollback fixture](../tests/fixtures/catalogue.sql) runs twice per database. This tests clean rebuilds and repeatable fixtures. Never replay an already recorded DDL migration against Mumbai. CI simulates database roles. It does not exercise Supabase Auth, HTTP or the complete managed stack.

The fixture creates 42 synthetic posts across visible and hidden parents. Expected client visibility is 12 rows including three active posts. Checks include an extended deadline, unknown cutoff, overdue review, exact expiry boundary, IST date conversion, future opening, walk-in, cancellation, duplicate and invalid window rejection, draft isolation and write denial. The workflow also checks all 20 [registry](../data/source-registry.json) entries remain disabled without polling intervals. Source authorization remains open. No outreach or collection was performed.

## Operations

The project remains Free and the repository public. This run used no paid feature. Recheck [GitHub billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [Supabase limits](https://supabase.com/pricing) before expanding.

- The only security advisory was the existing [pg_net extension in public](https://supabase.com/docs/guides/database/database-linter?lint=0014_extension_in_public). PostgreSQL reports it as non-relocatable. Leave the pilot unchanged and review extension privileges before enabling workers.
- Four [unused index notices](https://supabase.com/docs/guides/database/database-linter?lint=0005_unused_index) are expected on empty tables. Revisit with representative query plans.
- The hosted project also records two earlier pilot migrations outside the production chain. Reconcile pilot history before using automated CLI pushes. Keep deployments reviewed and version-matched. Never run the fixture in production.
- For a visibility incident revoke client reads on the view and base tables in a reviewed transaction, verify denial with both roles and restore grants only after corrective migration and tests. Preserve pilot objects and data.
