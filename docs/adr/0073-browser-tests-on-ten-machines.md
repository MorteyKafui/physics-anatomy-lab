# 0073. CI shares the browser tests by time, on ten machines

- Status: proposed (accepted when the pull request that adds this record is merged)
- Date: 2026-12-25
- Changes: the number of machines in [0067](./0067-browser-tests-on-several-machines.md), and how the
  tests are shared between them. What CI checks stays the same.

## Context

A pull request that can change the site waited 10 min 56 s for CI (the median of the last six full
runs, 24 and 25 December 2026). Nearly all of that was the slowest of six machines. Each had the same number of tests,
but one tested for 9.3 minutes while another took 7.2.

## Decision

- **Each machine gets the same amount of time, not the same number of tests** (`e2e/scripts/share.ts`,
  from the timings in `e2e/timings.json`).
- **Ten machines**, up from six.
- **Still two tests at a time on each machine, still with a trace, still no retries.**

## Alternatives considered

- **Three or four tests at once.** Not yet: over the same tests, three saved 14% and four 13%, with the
  processor over 90% busy.
- **No traces.** Not yet: with three at once it saved 31%, but tests failed on 4 of 9 machines, against none of
  9 with traces. The faster runs find races in the tests or the app; those need fixing first.
- **Blacksmith or Depot runners.** Not possible: both need the repository to belong to a GitHub
  organisation, and this one belongs to a personal account. GitHub's own are free for a public repository.

## Consequences

- One run uses up to 16 of the 20 machines GitHub's free plan gives at once, up from 12, so two runs at the
  same time queue for longer. About a quarter of runs overlapped another.
- Old timings make the shares less even, never incomplete: `whole-run.ts` still fails a run in which any
  test is missing or ran twice.
