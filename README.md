# Hire

Hire helps candidates discover Indian public-sector vacancies and apply through official recruitment channels.

**Status** — Feasibility studies through Phase 3C are complete. Production design is documented. The next milestone is a synthetic catalogue with tested access policies. Live monitoring is disabled pending verified source permissions.

[Documentation and research](docs/README.md) · [Architecture](docs/architecture.md) · [Database design](docs/database.md) · [Implementation plan](docs/roadmap.md)

## Planned experience

- Browse all active posts or run separate saved searches with skills, experience and optional private CVs.
- See matching reasons, deadlines, corrections and withdrawals in one place.
- Follow official application links. Candidates manage applications and personal status themselves.

## Development

The target is ₹0 for personal use with a Vercel frontend and Supabase Free in Mumbai. GitHub hosts source control and bounded tests. The existing Python scripts and hosted experiments are research artifacts.

Run the Python pilot unit tests with `python -m unittest` on Python 3.12 in a cloud test environment. Keep live collection disabled. This repository is public. Never commit secrets or candidate data.
