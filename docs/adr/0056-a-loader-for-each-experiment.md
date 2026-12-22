# 0056. Each experiment and simulation has its own loader

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-22
- Replaces part of: the board `LessonDetails.dc.html` (approved 2026-12-18), which gave the whole
  site one loader, the pendulum

## Context

Every page of the app opened on the pendulum, whatever was opening. A student opening Ohm's law saw
the wrong apparatus. The simulations had no loader: their apparatus is drawn by the browser, so its
place stayed blank until the page's code had arrived.

## Decision

Opening an experiment, or any page about it, shows that experiment's own apparatus doing its job:
the jockey moves along the wire, the screen looks for the image, the stirrer goes up and down, the
hot block is lifted out. Opening a simulation shows its own too. The pendulum keeps the loader it
had, and stands in for a page about no experiment.

`packages/apparatus/scripts/loaders.ts` photographs the lab's own figures into two or three small
pictures each, and the stylesheet moves them. A loader needs no script, so it shows before the
page's code arrives. A new experiment or simulation adds its figure there; a test fails until it
has a loader.

## Consequences

- A page downloads only its own loader's pictures. All of them are in the offline pack, about
  230 KB together, inside its 4 MB (ADR 0054).
- The pictures do not follow a change to an apparatus by themselves: run the script again.
