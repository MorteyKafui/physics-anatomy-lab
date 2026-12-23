# 0066. A simulation is kept offline once it is opened, or with its topic

- Status: proposed (Mortey approved keeping simulations offline by topic in chat, 2026-12-23; accepted
  when the pull request that adds this record is merged)
- Date: 2026-12-23
- Changed by: [0069](./0069-no-keep-offline-button.md), which removes the button that kept a topic or
  every simulation
- Changes: what [0054](./0054-offline-pack-budget-4-mb.md)'s 4 MB holds, not the figure; "offline" in
  [0049](./0049-simulations-beside-practicals.md)

## Context

The service worker kept the whole site on every device: 3.99 MB of a 4 MB budget (pull request 250), so
no more simulations fit. The roadmap adds 25. At about 0.08 MB each, keeping them all for everyone would
take the pack to about 6 MB, for visitors who often pay for their data.

The budget has been raised three times in a week (ADRs 0051, 0052 and 0054). ADR 0054 says to make room
before raising it again. Mortey's rule since: a limit may go up, but only for a reason.

## Decision

- **Everyone keeps** the shell, the six experiments, the reading pages, the Simulations page and the code
  all simulations share.
- **A simulation's page and the files only it uses** are kept once that simulation is opened. The
  Simulations page can also keep every simulation, or a topic, before a lesson with no connection.
- **All of it or none:** a simulation counts as kept only when every file has arrived. A new version of
  the site brings the kept ones with it, or does not take over.
- **With no connection, one that is not kept** leads to the Simulations page, which says so.
- The build works out each simulation's files by following what every page can ask for. A file nothing
  seems to ask for stays with everyone's, so a mistake costs bytes and never a broken page.

## Limits

| Limit                      | Before | Now              | Measured                               |
| -------------------------- | ------ | ---------------- | -------------------------------------- |
| What everyone keeps        | 4 MB   | 4 MB, not raised | 3.71 MB, down from 3.99                |
| One simulation's own files | none   | 150 KB, new      | String 33 KB, tube 86 KB, flask 103 KB |

150 KB is the largest simulation today with half as much again, for the lenses, the projectile and others
that may need a larger figure. It is under a second of slow 4G.

## Alternatives considered

- **Raise the pack to 6 MB or more.** Rejected: every visitor would download every simulation, and the
  figure would have to go up again with each release.
- **Keep nothing until it is asked for.** Rejected: a student who used a simulation in class expects it to
  open at home.

## Consequences

- A simulation that was never opened no longer works offline. That is new, and the site says so where it
  matters.
- What is kept stays on the device, and nothing is sent anywhere (ADR 0050).
- `e2e/tests/performance.spec.ts` holds both limits; `simulations-offline.spec.ts` and
  `simulation-packs.test.ts` hold the behaviour.
