# Hire

[Open the synthetic dashboard](https://hire-five-eta.vercel.app) · Vercel Hobby

Hire helps candidates discover Indian public-sector vacancies and apply through official recruitment channels.

**Status** — [Phase 4](docs/phase-4.md) is installed on Supabase Free in Mumbai. Catalogue tests pass on GitHub Actions. The [Phase 5 dashboard](docs/phase-5.md) uses synthetic vacancies and simulated applications. Live monitoring is disabled pending verified source permissions.

[Documentation and research](docs/README.md) · [Architecture](docs/architecture.md) · [Database design](docs/database.md) · [Implementation plan](docs/roadmap.md)

## Planned experience

- Browse all active posts or run separate saved searches with skills, experience and optional private CVs.
- See matching reasons, deadlines, corrections and withdrawals in one place.
- Follow official application links. Candidates manage applications and personal status themselves.

## Development

The target is ₹0 for personal use with a Vercel frontend and Supabase Free in Mumbai. GitHub hosts source control and bounded tests. The existing Python scripts and hosted experiments are research artifacts.

Run the Python pilot unit tests with `python -m unittest` on Python 3.12 in a cloud test environment. Keep live collection disabled. This repository is public. Never commit secrets or candidate data.
