# 0065. Seven more simulations before launch, and the real thing where no bench can hold it

- Status: accepted (Mortey, 2026-12-23, in chat: "add planets and orbits aspect as well", "lets start
  now"; merging the pull request that adds this record accepts it)
- Date: 2026-12-23
- Changes: the master plan's "more follow after launch" (Phase 9) and its risk row "six practicals and
  three simulations before more"; one rule of [0049](./0049-simulations-beside-practicals.md)
- Plan: [simulations roadmap](../planning/simulations-roadmap.md)

## Context

There are three simulations, all in waves and sound. What is left before launch needs people and
accounts: the physics reviewer, five testers and hosting. Building can go on beside it.

ADR 0049 says a simulation is real apparatus. Gravitation is on the syllabus, and Mortey asked for
planets and orbits, but no bench holds a planet.

## Decision

- **Seven simulations are built before launch:** laser and slits, lenses, mass on a spring, projectile
  launcher, lamps in series and parallel, gas in a syringe, and planets and orbits. The other 18 on the
  roadmap follow after launch, one release at a time.
- **Launch does not wait for them.** One that is not finished stays out of the menus.
- **A simulation shows real apparatus, or the real thing itself where no bench can hold it.** Planets and
  orbits draws the bodies themselves. Where sizes and distances cannot share a scale, the drawing says so.
  Everything else in ADRs 0049 and 0061 holds for it.

## Consequences

- The site can launch with ten simulations, or with fewer.
- The physics reviewer has seven more models to approve, sent together.
- Things that cannot be seen as they are, such as quantum wells, stay out.
- The master plan is a Claude Doc owned by the main account, so the main account adds this phase there
  and exports it here (AGENTS.md).
