# 0051. The offline pack's budget is 3.25 MB

- Status: superseded by [0052](./0052-offline-pack-budget-3-5-mb.md) (2026-12-17); accepted by
  Mortey, 2026-12-17, in chat
- Date: 2026-12-17
- Changes: the master plan's "Performance budgets" row "Offline pack per experiment: 3 MB or
  less", enforced for the whole site by `e2e/tests/performance.spec.ts`

## Context

The service worker keeps the whole site for offline use: every page, every practical, every
simulation's figure and the report's fonts. The test holds all of it to 3 MB compressed. The
plan's wording, "per experiment", was never what the test measured: it has always been the whole
site's pack.

Phase 9 adds the resonance tube and the singing flask, each a detailed Anatomy figure in real lab
materials. The figure modules were first made smaller without changing a point: path data written
as relative steps, which halved each figure's compressed size. That brought the pack back to
2.98 MB with the tube. With the flask it is 3.04 MB (3,187,281 bytes), 41 KB over. Cutting more
would mean taking detail out of the apparatus, which Simulations exist to show (ADR 0049).

## Decision

The offline pack may be 3.25 MB compressed for the whole site, up from 3 MB. It is still measured
for the whole site, as the test does now. The JavaScript and LCP budgets are unchanged.

## Consequences

- `e2e/tests/performance.spec.ts` checks the offline pack against 3.25 MB.
- After Phase 9 the pack has about 0.2 MB of room. Each new practical or simulation still writes
  its figure module compacted (`packages/apparatus/figures/compact-svg.mjs`) and reports the
  pack's size in its pull request.
- The master plan's budget row needs the new figure. The plan is a Claude Doc owned by the main
  account, so the main account changes it there and exports it here (AGENTS.md); until then this
  record is the source.
