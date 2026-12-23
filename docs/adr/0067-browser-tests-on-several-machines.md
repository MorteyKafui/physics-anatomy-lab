# 0067. CI runs the browser tests on several machines, and checks that none is missing

- Status: proposed (Mortey asked for it in chat, 2026-12-23: "how can we make it fast but accurate and
  precise going forward"; accepted when the pull request that adds this record is merged)
- Date: 2026-12-23
- Changes: how the gates of [0014](./0014-engineering-system.md) run, not what they check

## Context

A pull request waited 28 to 46 minutes for CI. Of a 34-minute run, 98% was one job running 966 browser
tests on one machine, two at a time. The same suite took 31 minutes one time and 45 another. A failure
was often known only at the end, so a mistake cost about an hour. A pull request that changed only documents
waited 42 minutes.

## Decision

- **Six machines share the desktop and phone tests**, each with its own build and server.
- **The performance budgets have a machine to themselves**, so nothing runs beside what they time.
- **A last job puts the parts together.** "End to end, accessibility and performance" is green only when
  every part passed and every test in Playwright's own list ran once and passed, or skipped itself. It
  lists the slowest tests on each run (`e2e/scripts/whole-run.ts`).
- **A pull request that changes only `docs/`, `design/` or Markdown at the root skips the browser tests.**
  Nothing in the apps, packages or tests reads those files. A push to `main` always runs everything.
- **Still no retries**, and no limit changes.

## Alternatives considered

- **More tests at once on one machine.** Rejected: five at once gave timeouts and crashes in tests that
  pass two at a time, and a gate that fails good work is not accurate.
- **Only the tests a change seems to affect.** Rejected: a guess that is wrong lets a fault through.
- **Fewer phone tests.** Rejected: most students are on phones.

## Consequences

- A full run uses about 12 of the 20 machines GitHub's free plan gives at once, so two or more pull
  requests together may queue. More machines each would make that worse.
- If code ever reads a file in `docs/` or `design/`, or Markdown at the root, the `scope` job in
  `.github/workflows/ci.yml` must stop skipping it.
