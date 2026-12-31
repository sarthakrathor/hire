# Phase 6 · Private account beta

[Open Hire](https://hire-five-eta.vercel.app) · [Index](README.md) · [Database](database.md) · [Roadmap](roadmap.md)

The Vercel Hobby deployment uses the existing Mumbai Supabase Free project. Listings are fictional. Accounts, saved profiles and uploads persist in Supabase. Keep sensitive personal documents out of the beta. No external email provider, paid integration, hosted CI database or background worker was added.

## Try the workflow

1. Select **Sign in** and enter the address associated with your Supabase project team. Open the newest email link in the same browser and browser profile. Sign-in uses a single-use PKCE exchange. A new email link also restores access without a password. Use My account to sign out on shared devices.
2. Search Software Engineer and apply the desired filters. Choose **+ Save search**, name the profile SE, enter your experience in whole years and add comma-separated skills. Save.
3. Select **Explore** to clear the previous criteria. Repeat for Field Deployment Engineer and Data Engineer. Click a profile to rerun it. **All matches** shows each job once and lists the matching profiles and skills.
4. Edit the dashboard query and filters before choosing **Edit profile** to update an existing profile. Changes are temporary until saved. Minimum experience in the sidebar filters the advertised threshold exactly. Personal experience instead excludes jobs requiring more years. Preferred skills rank by exact case-insensitive matches with newest first on ties. Combined ranking takes the highest matching profile score.
5. Under **Edit profile**, upload a sample PDF. Download a backup before removing the file. Remove the PDF first to replace it or delete its profile. CV text is never extracted or submitted. Retain your original separately.

## Authentication and delivery

The production Site URL is https://hire-five-eta.vercel.app with no additional wildcard redirects. Email signup and confirmation are enabled. Anonymous sign-in is disabled. Client configuration uses a publishable key only. Callback codes are removed from the address bar. Account changes remount the dashboard to clear private state.

[Supabase built-in email](https://supabase.com/docs/guides/auth/auth-smtp) restricts recipients to project team addresses and is rate limited. This is a personal beta. Do not grant project administration rights to candidates to work around delivery restrictions. Assess a separate email or OAuth provider and its free limits before public onboarding. Never copy a live verification link into an issue, log or CI job.

## Data boundaries

- [Migration](../supabase/migrations/20261231162422_hire_profiles_private_cvs.sql) installs public.search_profiles with owner RLS, immutable owner and slot, case-insensitive per-account names, validated filter keys and field length limits. Slots 1–6 are unique per owner. No guest table grants.
- The private hire-cvs bucket allows application/pdf and a maximum of 2,097,152 bytes per object. The client checks the PDF header. MIME metadata and a header check cannot guarantee a safe PDF. There is no malware scan. Downloads use the signed-in session with no public or signed sharing URL. Treat files as untrusted.
- One object path per profile uses the authenticated UUID and slot. Storage policies check the profile on insert and owner folder on reads and removals. No overwrite grant. A database trigger blocks removing a profile with an attached file. No filenames or document content go into the search table.
- The private membership table serializes first-profile allocation with an advisory lock. Fifty identities can hold six slots each, limiting normal stored PDFs to 600 MiB. The cap applies to profile owners, not Auth signups. Deleting all profiles retains the membership until account removal. Monitor shared storage, egress, Auth, database and build usage independently. No automatic plan upgrade was requested.
- Account closure is operator-assisted. Verify identity, revoke sessions, wait for outstanding tokens to expire, delete objects through the Storage API, then remove the Auth user and verify cascades. Never directly delete Storage metadata. Profile and file deletion are self-service.
- Keep operator backups private. [Database backups exclude Storage file contents](https://supabase.com/docs/guides/platform/backups). The disposable test exercises PDF download, removal and restoration. A full hosted recovery drill remains a gate for real candidate data.

## Verification

[Standalone catalogue](https://github.com/sarthakrathor/hire/actions/runs/52999095077) and [full migration chain](https://github.com/sarthakrathor/hire/actions/runs/52999094980) passed on disposable runners. The latter created two users and six profiles, exercised REST read/update/delete isolation, rejected foreign owner assignment, invalid filters and duplicate names, and tested object isolation, anonymous access, size, MIME, overwrite, delete ordering and restore. The plain Postgres workflow covers Phase 4 only. Supabase-specific changes require the full stack workflow.

[Dashboard tests](https://github.com/sarthakrathor/hire/actions/runs/52999349974) passed. The live site showed 12 guest listings, the email form and one result for Data Engineer after closing the form. Hosted inspection confirmed the exact migration, profile RLS, denied guest reads, private bucket configuration and production callback. No personal email was sent during the live smoke test.

[End-to-end account test](https://github.com/sarthakrathor/hire/actions/runs/52999480453) passed with a disposable Supabase mailbox and a 390 px Chromium viewport. It followed the email callback, created SE, FDE and DE, reloaded the workspace, verified combined results, selected SE, uploaded and downloaded a synthetic PDF, removed the file and profile, and signed out. This verifies the application flow independently of hosted email deliverability. Run [Account isolation](../.github/workflows/accounts.yml) to repeat the API and browser checks.

## Operations

The internal membership table intentionally has RLS and no client policy. Supabase also flagged the owner policy for query planning despite scalar subqueries around Auth calls. Recheck with realistic plans before expansion. The pre-existing pg_net warning remains under review. Keep external discovery off. The [Phase 7 private inbox](phase-7.md) supports a bounded synthetic schedule.

To roll back the UI, redeploy the last verified Phase 5 build. This alone does not revoke database access. If isolation is suspect, revoke profile grants and disable bucket policies through a reviewed emergency migration, verify direct denial and reconcile files before restoring access. Preserve user data. Future notice follows, event alerts and verified external applications require the live catalogue integration.
