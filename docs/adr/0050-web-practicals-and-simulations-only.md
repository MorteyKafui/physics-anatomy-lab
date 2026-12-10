# 0050. The web practicals and simulations only: no admin portal, classes, accounts or API

- Status: proposed (Mortey asked for it in chat, 2026-12-10; accepted when the pull request is
  merged)
- Date: 2026-12-10
- Supersedes: [0047](./0047-open-lab-accounts-off.md) and [0048](./0048-anonymous-usage-counts.md);
  the account, class, sync, AI and admin parts of [0008](./0008-ai-from-the-api.md),
  [0011](./0011-accounts-optional.md), [0016](./0016-own-backend-fastapi-postgresql.md),
  [0017](./0017-dashboards.md), [0023](./0023-local-postgresql-no-docker.md),
  [0030](./0030-admin-portal-dark-dashboard-pattern.md),
  [0038](./0038-sign-in-sessions-and-class-codes.md), [0039](./0039-event-sync-and-adoption.md),
  [0040](./0040-admin-access-audit-aggregates.md), [0041](./0041-live-classes.md),
  [0042](./0042-consent-export-and-deletion.md) and [0043](./0043-claude-from-the-api-streamed.md);
  and the 3D bench spike of [0036](./0036-3d-bench-anatomy.md), which lived in the admin portal

## Context

Since ADR 0047 the site has run with accounts switched off: no sign-in, classes, live classes,
sync or AI help reached a visitor. ADR 0047 kept the code in case a school pilot needed it. What
the API still answered was the admin portal, the exam's question bank (filled only by teachers
and the admin portal) and the anonymous usage counts (read only by the admin portal).

Mortey wants the project to focus on the web practicals and simulations, and will build the admin
and classroom features again if they are needed.

## Decision

- Remove the admin portal (`apps/admin`), the API (`apps/api`), its generated client
  (`packages/api-client`), the usage counter (`packages/usage`) and the load tests.
- Remove the web app's sign-in, join, account and teacher pages, the accounts switch, the AI
  tutor and report review, the exam's question bank, and the usage beacon. The What if panel
  stays: it runs offline on the scenario model, with no AI.
- The site is static pages and the lab in the browser. Work stays on the device; the Terms and
  Privacy pages say that nothing is kept about a visitor on our servers.
- Old links to `/sign-in`, `/join`, `/account` and `/teach` still redirect to `/` with a 307,
  and stay disallowed in `robots.txt`.
- Everything removed is in the git history at commit `59b601d` (the last commit before this
  record), so it can be brought back.

## Consequences

- No personal data about anyone, children included, is collected or stored.
- There is no server to run, secure or pay for: no PostgreSQL, Neon, Fly or Anthropic key.
- Teachers set a practical by sending its link; students hand in the exported PDF (as under
  ADR 0047). There are no usage numbers until a privacy-safe analytics service is chosen.
- The exam shows the built-in follow-up questions only.
- Bringing classes, accounts or AI back needs a new record, a reviewed backend and a review of
  the Terms and Privacy pages.
- The master plan's Phase 3 and AI items, and the boards for the removed screens, stay in the
  Claude Doc and on the design canvas; the main account marks them as removed there.
