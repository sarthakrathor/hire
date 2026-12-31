# Phase 5 · Synthetic discovery dashboard

[Documentation](README.md) · [Client](../web/main.tsx) · [Sample records](../web/jobs.ts) · [Browser tests](../web/dashboard.spec.ts)

The React and TypeScript client runs as a static Vite build. No Supabase credentials, accounts, live feeds, tracking pixels or application submissions are used. Search terms stay in memory. The tab stores only a synthetic baseline day in session storage. A fresh session resets the demonstration dates.

## Explore

Of 14 fictional records, 12 start active. One is expired and one withdrawn. Search matches every keyword across roles, employers, skills, cities and demo IDs. Combine location, employer, qualification, exact advertised minimum years, mode and days remaining. Order by newest, nearest cutoff or vacancy count. Open a card to see its eligibility and dates. For example, search React in Bengaluru and preview the Software Engineer application.

The demo counts calendar days in India and keeps jobs visible through the final day. It rechecks on focus, hash changes and a 15-second timer. Online previews stay on the same origin and collect nothing. Walk-ins do not offer an online action. Expired and withdrawn deep links cannot open the preview. Verified publisher redirects, real source timestamps and database pagination remain live integration work.

## Cloud build and release

Run the [Dashboard workflow](../.github/workflows/dashboard.yml) on a standard public GitHub runner. It uses Node 22, installs packages, type-checks, builds and tests the preview with Chromium at 390 and 1366 pixels. Top-level versions are pinned. Transitive dependencies can change until a lockfile is committed.

For a personal [Hobby deployment](https://vercel.com/docs/plans/hobby), import sarthakrathor/hire, branch main, root directory web, framework Vite, build command npm run build and output dist. Use the included vercel.app domain. No environment variables, paid integrations or database connection are needed. Confirm the synthetic banner, search, details and blocked withdrawal link after deployment. Revert the failing web change and redeploy a tested revision if needed.

## Verification

[GitHub Actions run 52996556950](https://github.com/sarthakrathor/hire/actions/runs/52996556950) passed the production build and both Chromium scenarios. Earlier tests caught a missing React runtime import and a race in the walk-in dialog test. Both were corrected. Deployment awaits Vercel sign-in and Hobby workspace verification.
