# Phase 5 · Synthetic discovery dashboard

[Documentation](README.md) · [Client](../web/main.tsx) · [Sample records](../web/jobs.ts) · [Browser tests](../web/dashboard.spec.ts)

This report describes the original guest-only build. The [current account beta](phase-6.md) connects to Supabase for authentication, saved profiles and private files.

The React and TypeScript client runs as a static Vite build. No Supabase credentials, accounts, live feeds, tracking pixels or application submissions are used. Search terms stay in memory. The tab stores only a synthetic baseline day in session storage. A fresh session resets the demonstration dates.

## Explore

Of 14 fictional records, 12 start active. One is expired and one withdrawn. Search matches every keyword across roles, employers, skills, cities and demo IDs. Combine location, employer, qualification, exact advertised minimum years, mode and days remaining. Order by newest, nearest cutoff or vacancy count. Open a card to see its eligibility and dates. For example, search React in Bengaluru and preview the Software Engineer application.

The demo counts calendar days in India and keeps jobs visible through the final day. It rechecks on focus, hash changes and a 15-second timer. Online previews stay on the same origin and collect nothing. Walk-ins do not offer an online action. Expired and withdrawn deep links cannot open the preview. Verified publisher redirects, real source timestamps and database pagination remain live integration work.

## Cloud build and release

Run the [Dashboard workflow](../.github/workflows/dashboard.yml) on a standard public GitHub runner. It uses Node 22, installs packages, type-checks, builds and tests the preview with Chromium at 390 and 1366 pixels. Top-level versions are pinned. Transitive dependencies can change until a lockfile is committed.

For a personal [Hobby deployment](https://vercel.com/docs/plans/hobby), import sarthakrathor/hire, branch main, root directory web, framework Vite, build command npm run build and output dist. Use the included vercel.app domain. No environment variables, paid integrations or database connection are needed. Confirm the synthetic banner, search, details and blocked withdrawal link after deployment. Revert the failing web change and redeploy a tested revision if needed.

## Verification

[GitHub Actions run 52996556950](https://github.com/sarthakrathor/hire/actions/runs/52996556950) passed the production build and both Chromium scenarios. Earlier tests caught a missing React runtime import and a race in the walk-in dialog test. Both were corrected. Vercel confirmed the Hobby workspace and a successful production deployment.

## Live demo

[Open Hire](https://hire-five-eta.vercel.app) · [First deployed revision](https://github.com/sarthakrathor/hire/commit/eaffd54607db243da19295b9b42ed233b8d2e3a8)

Project `hire` imports the existing main branch through Vercel for GitHub. The root is `web` with the Vite preset. Production here refers to the hosting environment. All vacancies remain fictional. No paid add-on, custom domain or Supabase connection was configured.

| Live browser check | Observed |
| --- | --- |
| Fresh load and refresh | Synthetic demo label and 12 active jobs |
| Closing soon | Graduate Engineer first |
| Bengaluru and React | Software Engineer was the sole result |
| Details and online preview | Eligibility, dates and a simulated application with no form |
| Unmatched query and reset | Empty state, then all 12 jobs |
| Walk-in | Project Assistant with attendance instructions and no online action |
| Direct application routes for DEMO-113 and DEMO-114 | Expired and withdrawn jobs both reported unavailable |

The mobile and desktop widths were exercised in CI. The live checks above used the in-app browser. Keep live sources disabled pending permission. Pagination, unknown fields, amended deadlines and verified external redirects still need integration coverage before real data is enabled.
