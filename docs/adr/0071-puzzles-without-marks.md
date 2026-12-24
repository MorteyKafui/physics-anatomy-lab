# 0071. A simulation may set a puzzle, and gives no marks

- Status: proposed (Mortey approved the plan's "Work it out" in chat, 2026-12-24; accepted when the pull
  request that adds this record is merged)
- Date: 2026-12-24
- Adds to: [0061](./0061-simulation-screen.md), the shared simulation screen. Keeps
  [0049](./0049-simulations-beside-practicals.md): a simulation has no steps, marks, coach or report
- Plan: [what the built simulations lack](../planning/simulations-gaps.md), S3

## Context

"Try this" asks a visitor to find a set-up, and the screen shows every answer as they go. PhET and oPhysics
also hide a value, ask for a guess, or set a target. That makes people use the apparatus to find something
out, as in a laboratory. But being told "yes" is close to being marked, and ADR 0049 rules marks out.

## Decision

- **Work it out** is a part of the panel, closed until asked for. Nobody has to open it.
- **Four kinds:** find a hidden value with the apparatus; guess what will happen, then see it; change
  the apparatus until your graph lies on a given one; and work out how to hit a target, then let it go (the
  projectile launcher brought this one). A graph is judged once a run is over, and by how it
  looks, not by the settings: another way to the same line is right too.
- **It answers "yes" or "not yet", and why.** Each "not yet" brings a hint, and the last hint is the whole
  way to do it. "Show me" is there from the start.
- **No score, count of tries, timer, level, star or streak.** Nothing is kept once the puzzle is left, and
  nothing leaves the device.
- **What gives a hidden value away is put away** until it is found: the formulas with numbers, the readings,
  and the graph, rays or controls the puzzle names. The apparatus itself always works, and can always be
  read.
- **The physics decides.** The hidden value is given to the same model as any other set-up, and the answer
  is checked against it. How close counts as right comes from how well the apparatus can be read.
- **Leaving brings back** the set-up the visitor had.

## Consequences

- Every simulation should have at least one. It is a definition in the simulation's own folder.
- The panel for it loads when a puzzle is first started, so it costs nothing until then.
- A share link and a picture would give the value away, so both wait until the puzzle is left.

## Alternatives considered

- **Levels and stars, as in PhET's balancing game.** Rejected: marks by another name.
- **Only more "Try this".** Rejected: with every answer on screen there is nothing to work out.
