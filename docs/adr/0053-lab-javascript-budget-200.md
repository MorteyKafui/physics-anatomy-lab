# 0053. The lab's JavaScript budget is 200 KB on top of the shell

- Status: accepted (Mortey, 2026-12-17, in chat: "increase the javascript room so that the CI
  will stop failing")
- Date: 2026-12-17
- Supersedes: [0044](./0044-lab-javascript-budget-160.md) (160 KB on top of the shell)
- Changes: the master plan's "Performance budgets" row for the lab's JavaScript, enforced by
  `e2e/tests/performance.spec.ts`

## Context

Since ADR 0044 every practical has gained Fix the experiment, Review, What if, live tiles and
What changed, and the view following the step, each loading as much as it could after the bench.
On `main` the labs' first download measured 355.2 to 358.9 KB against 360 KB, the mixtures lab
1.1 KB under, and CI has measured about 0.9 KB more than local builds. Each new lab feature
tipped a lab over, and each pull request spent its time winning back a few hundred bytes.

Mortey asked for the remaining features from the demo-app review (good and bad labels and
Tricky steps, lesson details, the revision sheet, set-not-yet-measured, Watch both and Open on
the bench in every practical) to be built at once, and for room so CI stops failing.

## Decision

The lab may download 200 KB compressed on top of the 200 KB shell: 400 KB in all, up from 360 KB.
It applies to every practical and to the simulations, as the test checks them now. The shell's
own budget (200 KB), the offline pack (3.5 MB, ADR 0052), and the time-to-load and tap-response
budgets on the emulated benchmark phone are unchanged: those are the ones a student on a low-cost
phone feels, and they still fail a change that makes the lab slow.

## Consequences

- `e2e/tests/performance.spec.ts` checks each lab and simulation against 400 KB.
- After this the labs have about 41 KB of room. Code a lab needs only after the bench still loads
  when it is first used, and each practical's data stays in its own module imported by path, so
  no lab carries another's.
- A pull request that adds to the lab reports its first-download size, as before.
- The master plan's budget row needs the new figure. The plan is a Claude Doc owned by the main
  account, so the main account changes it there and exports it here (AGENTS.md); until then this
  record is the source.
