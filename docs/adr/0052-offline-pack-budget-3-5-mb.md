# 0052. The offline pack's budget is 3.5 MB

- Status: superseded by [0054](./0054-offline-pack-budget-4-mb.md) (2026-12-22); accepted by
  Mortey, 2026-12-17, in chat: "Raise it with an ADR"
- Date: 2026-12-17
- Supersedes: [0051](./0051-offline-pack-budget-3-25-mb.md) (3.25 MB)
- Changes: the master plan's "Performance budgets" row for the whole site's offline pack,
  enforced by `e2e/tests/performance.spec.ts`

## Context

The service worker keeps the whole site for offline use, so every feature a practical gains is in
the pack. The approved Fix the experiment board (design/mockups/FixExperiment.dc.html) brings Fix
the experiment, Review and What if to every practical. With Fix the experiment and Review merged,
`main`'s pack measured 3,372,355 bytes on a production build: 35.5 KB under 3.25 MB.

What if for the five practicals other than the pendulum takes the pack to 3,408,342 bytes, 466
bytes over. It was measured three ways on production builds:

- One panel shared by every practical, loaded the first time it opens: 3,408,342 bytes.
- A panel per practical, each with only its own model and words: 3,449,510 to 3,517,427 bytes.
  Each lazy chunk carries its own copy of the code it shares with its lab, so splitting adds
  copies rather than removing them.
- Building the panel into each lab: not possible. The labs' first-load JavaScript is 354 to 359
  KB against the 360 KB budget (ADR 0044), and the mixtures lab has under 1 KB left.

The board's next pieces, Watch both and Open on the bench in every practical, also need room.
Shrinking further would mean reworking how the shared lab code is split into chunks, with no
certain gain.

## Decision

The offline pack may be 3.5 MB compressed for the whole site, up from 3.25 MB. It is still
measured for the whole site, as the test does now. The JavaScript and LCP budgets are unchanged:
a first visit downloads no more than before, and the extra quarter of a megabyte is kept on the
device for offline use only.

## Consequences

- `e2e/tests/performance.spec.ts` checks the offline pack against 3.5 MB.
- With What if in every practical the pack measured 3.29 MB (299 files), so it has about 0.2 MB
  of room; builds of this site vary by a few tens of KB. A pull request that adds to
  the pack still reports its size, and lazy panels are still shared rather than split per
  practical (above).
- The master plan's rows that cite 3.25 MB (the budgets table, the risks table, "Compact figure
  modules" and the definition of done's proof) need the new figure. The plan is a Claude Doc owned
  by the main account, so the main account changes it there and exports it here (AGENTS.md);
  until then this record is the source.
