# Hire

[Open Hire](https://hire-five-eta.vercel.app) · Vercel Hobby

Hire helps candidates discover Indian public-sector vacancies and apply through official recruitment channels.

**Status** — [Phase 4](docs/phase-4.md) is installed on Supabase Free in Mumbai. Catalogue tests pass on GitHub Actions. The [Phase 6 personal beta](docs/phase-6.md) adds email sign-in for Supabase project team members, six saved searches per account and private PDF storage. The [Phase 7 inbox](docs/phase-7.md) lets signed-in members run one automated discovery demo and receive private job updates. A [manually reviewed reference](docs/phase-8.md) links to an official notice until its scheduled retirement. Search results, applications and notifications remain simulated. Use sample PDFs only. Live monitoring is disabled pending verified source permissions.

[Documentation and research](docs/README.md) · [Architecture](docs/architecture.md) · [Database design](docs/database.md) · [Implementation plan](docs/roadmap.md)

## Planned experience

- Browse all active posts or run separate saved searches with skills, experience and optional private CVs.
- See matching reasons, deadlines, corrections and withdrawals in one place.
- Follow official application links. Candidates manage applications and personal status themselves.

## Development

The target is ₹0 for personal use with a Vercel frontend and Supabase Free in Mumbai. GitHub hosts source control and bounded tests. The existing Python scripts and hosted experiments are research artifacts.

Run the Python pilot unit tests with `python -m unittest` on Python 3.12 in a cloud test environment. Keep live collection disabled. This repository is public. Never commit secrets or candidate data.
