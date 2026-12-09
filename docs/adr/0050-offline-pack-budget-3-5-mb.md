# 0050. The offline pack's budget is 3.5 MB

- Status: accepted (Mortey, 2026-12-09, in chat)
- Date: 2026-12-09
- Changes: the master plan's "Performance budgets" row "Offline pack per experiment: 3 MB or
  less", enforced by `e2e/tests/performance.spec.ts` for everything the service worker keeps

## Context

The test measures the whole offline pack: every page, script, font and picture the service worker
precaches, compressed. Three pull requests each passed it on their own branches: the coach demo
(#171), the features grid as product shots (#178) and the Anatomy pendulum (#176). Together they
put `main` near 3.1 MB. CI does not run the performance tests on pushes to `main`, so nothing
showed it until the next pull request, the shared simulation screen (#173), measured 3.22 MB. No
change on that branch could bring the pack under 3 MB: removing the whole simulation leaves `main`
over.

The largest parts of the pack are the report's two Noto Sans fonts (about 630 KB compressed,
needed to make the report's PDF offline), one shared script chunk of about 320 KB, and the
Anatomy figures. Simulations (ADR 0049) add a figure and a page each. The vibrating string adds
about 65 KB; the Simulations page's three card pictures about 180 KB.

## Decision

The offline pack may be 3.5 MB compressed, up from 3 MB. The JavaScript budgets (the shell's
200 KB and the lab's 160 KB on top, ADR 0044) and the load-time budgets are unchanged.

## Consequences

- `e2e/tests/performance.spec.ts` checks the offline pack against 3.5 MB.
- About 0.15 MB is left after the Simulations area. The next large additions (the resonance tube,
  the Helmholtz resonator, more Anatomy figures) should look first for savings: the report's fonts
  could be subset to the characters the report uses, and a figure's drawing should travel once
  (in its script, not also in the page's HTML), as the sonometer's does.
- The master plan's budget row needs the new figure. The plan is a Claude Doc owned by the main
  account, so the main account changes it there and exports it here (AGENTS.md); until then this
  record is the source.
