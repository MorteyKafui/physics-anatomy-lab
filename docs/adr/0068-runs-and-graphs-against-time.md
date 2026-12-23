# 0068. A simulation can be let go, and its graph draws as it moves

- Status: proposed (Mortey asked for moving graphs in chat, 2026-12-23; accepted when the pull request
  that adds this record is merged)
- Date: 2026-12-23
- Adds to: [0061](./0061-simulation-screen.md), the shared simulation screen

## Context

The screen's graph showed a set-up: a point on the model's line. The spring, the projectile and the
orbits are about what happens after something is let go, which a point cannot show.

## Decision

- **A simulation may have a run** (`Simulation.run`): the screen brings a button that lets go and holds
  again, Pause, Step, the seconds gone by, slower time (4 and 10 times), and graphs against time.
- **One clock** (`_screen/clock.ts`), kept out of React, tells the apparatus and the graph each moment, so
  both always show the same one.
- **A run is of one set-up.** Changing anything holds the apparatus again.
- **The lines are the model's**, worked out once for each window of time and uncovered as the clock moves.
  Record this keeps up to three earlier set-ups behind them.
- **On a phone** the graph stands right under the apparatus, and what lets go is on the stage.
- **With reduced motion** nothing moves: letting go draws the whole graph, and Step moves through it.

Mass on a spring is the first to use it.

## Consequences

- A simulation gives its motion as a function of time from the moment it is let go. One with no formula,
  such as a projectile in air, works its path out first and looks it up.
- Simulations without a run are unchanged.
