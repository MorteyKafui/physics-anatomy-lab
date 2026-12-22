# 0054. The offline pack's budget is 4 MB

- Status: accepted (Mortey, 2026-12-22, in chat: "Raise the limit"; the figure of 4 MB was
  proposed in the pull request that adds this record, and merging it accepts it)
- Date: 2026-12-22
- Supersedes: [0052](./0052-offline-pack-budget-3-5-mb.md) (3.5 MB)
- Changes: the master plan's "Performance budgets" row for the whole site's offline pack,
  enforced by `e2e/tests/performance.spec.ts`

## Context

The service worker keeps the whole site for offline use, so every feature is in the pack. Since
ADR 0052 every practical has gained live tiles and What changed, the view following the step,
Watch both, set-not-yet-measured and Open on the bench. `main` at
1b2f9d9 (#227) measured 3.45 MB (312 files) on a production build.

Where the model breaks (#229) has merged since. Three approved features are still to come: the
revision sheet, good and bad labels with Tricky steps, and lesson details with the apparatus
loader. Any of them could take the pack over 3.5 MB.

Part of the pack is repeated code: a lazy panel's chunk carries its own copy of what it shares
with each lab. Mortey was offered shrinking that first or raising the budget, and chose to raise it.

## Decision

The offline pack may be 4 MB compressed for the whole site, up from 3.5 MB. It is still measured
for the whole site, as the test does now. The shell and lab JavaScript budgets (ADR 0053) and the
time-to-load and tap-response budgets are unchanged, so a first visit's page downloads no more
than before. The extra half megabyte is kept on the device for offline use.

## Consequences

- `e2e/tests/performance.spec.ts` checks the offline pack against 4 MB.
- A student on a slow or paid connection may download up to half a megabyte more, once, to use
  the whole site offline.
- A pull request that adds to the pack still reports its size. Sharing the repeated code between
  practicals is the first thing to try before this budget is raised again.
- The master plan's rows that cite the pack's budget need the new figure. The plan is a Claude Doc
  owned by the main account, so the main account changes it there and exports it here (AGENTS.md);
  until then this record is the source.
