# Add a simulation

A simulation is its own files and a few lines in shared ones, so several can be built at once. What it
must be is in ADRs [0049](../adr/0049-simulations-beside-practicals.md),
[0061](../adr/0061-simulation-screen.md) and [0065](../adr/0065-seven-simulations-before-launch.md);
which come next is in the [roadmap](../planning/simulations-roadmap.md). The vibrating string is the
one to copy from. Below, `<id>` is its address, such as `laser-and-slits`.

## Its own files

| What                                                 | Where                                                             |
| ---------------------------------------------------- | ----------------------------------------------------------------- |
| Model, with tests against the analytic result        | `packages/physics/src`, `packages/physics/test`                   |
| Independent Python model and its fixtures            | `validation/pa_validation`, `validation/scripts/make_fixtures.py` |
| Figure: the Anatomy kit's build, and its live layer  | `packages/apparatus/figures/<id>`, `packages/apparatus/src/<id>`  |
| Loader: what of the figure is seen, and what moves   | `packages/apparatus/scripts/loaders/<id>.tsx`                     |
| Words: its tour and all its screen says              | `packages/i18n/src/simulations/<id>.ts`                           |
| Screen: `model.ts`, `walk.ts`, `sim.tsx`, `page.tsx` | `apps/web/src/app/simulations/<id>`                               |
| Its own end-to-end test                              | `e2e/tests/<id>.spec.ts`                                          |

## The lines in shared files

1. `apps/web/src/app/_landing/simulations.ts`: its id, topic and whether it is live. Keep `live: false`
   until it is finished.
2. `packages/i18n/src/simulations/names.ts`: its name; and `cards.ts` beside it: its line, its picture's
   description and the words it is searched for by.
3. `packages/i18n/src/index.ts`: its words, in `SimulationWords`.
4. `packages/apparatus/package.json`: its figure and stylesheet, in `exports`.
5. `packages/physics/src/index.ts`: its model.
6. `e2e/tests/simulation-walk.spec.ts`: where its formula breaks, as a visitor sees it.

Something that is let go and moves by itself also gives a `run` (ADR 0068): copy mass on a spring. Draw it
from the clock's moment alone, never from the moment before, because a visitor can go back along the graph.
Give `bars` to a graph whose lines are shares of one thing, such as energy, and `stopwatch` where a
laboratory would time it by hand.

Every new simulation also gives `happens`: its formulas, said in words and worked out with the visitor's
numbers, and what each quantity does. Where it has set-ups with a name, such as a slide at 2F, it gives
`cases` too. A case moves only what it is about, and never finds the first thing to find. Copy both from
`cases.ts` of the lenses, with its test that every sum printed gives the number printed.

And it gives at least one of `puzzles` (ADR 0071): a hidden value the apparatus can find, a guess about
what it will do, a graph to match, or something to hit. Hide whatever would give the value away. `graph: "others"` leaves the run's first graph to be read. Copy `puzzles.ts` of the lenses, with its test
that a careful reading always gives the right answer.

An apparatus the visitor builds from parts gives `build` (ADR 0074): copy the circuit bench. Keep what is
on it as text, so that Undo, the share link and "the same set-up" all use one thing.

`page.tsx` takes its title, description and link preview from `simulationMetadata("<id>")`, and puts
`<SimulationData id="<id>" />` before the screen (ADR 0072). Its description is its card's line.

The menus, the Simulations page, the shelf, the sitemap, the social card, `/llms.txt`, the offline pack, the size and speed limits, and the
accessibility, loader, scrolling and offline tests all read the list in step 1.

## Its pictures

```powershell
bun packages/apparatus/scripts/loaders.ts <id>
bun packages/apparatus/scripts/card-pictures.mjs --only=<id>
```

The card is taken from the figure's own page, `figures/<id>/<id>-light.html`. The laser and slits'
`page.ts` makes that page from the live figure, so nothing is drawn twice: copy it.

The first command leaves every other loader as it is. Two branches that both add a loader will clash in
`packages/ui/src/loaders.css` and `loaders.ts`: keep both lines, or run it again.

## Before the pull request

```powershell
bun run check
bun run build
bun run --cwd e2e e2e <id> simulation loaders accessibility --workers=2
```
