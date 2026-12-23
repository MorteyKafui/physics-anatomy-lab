# 0061. The simulation screen: a stage, tools, a graph that follows, something to find

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-22
- Replaces: the board `Simulation.dc.html`. Keeps ADR 0049: simulations stay free, unmarked, on
  real apparatus and offline, on one shared screen
- Board: `design/mockups/redesign/sims.html`

## Context

The apparatus shared a scrolling page with its legend, time controls, graph and the model's edge,
so the graph was usually off screen while a slider moved. Each simulation opened on its answer (the
tube already booming), and listed three hard prompts written in symbols. The slider was the only
quick way to set a value, and there was no way from one simulation to the next.

## Decision

- **One screen.** The apparatus fills a stage, with the graph always under it and one panel beside
  it. On a phone the stage is held at the top, so the apparatus is seen answering while a control
  is worked. The bottom sheet, its tabs and the "bigger screen" notice go.
- **A question, a number, something to find.** The panel opens with what the simulation asks, in
  plain words, the one number to watch, and one thing to find. The next comes when that is found,
  with why it happened. A simulation opens away from every answer.
- **Tools to pick up**, in a tray on the stage. A sound meter and a ruler hang in the tube; "Two
  waves" shows the pair that make a standing wave; "Record this" drops the set-up on the graph.
- **The graph follows** every change. A recorded point is the set-up itself, so it moves with the
  graph that is chosen, and it is drawn hollow once the line on show is not its own.
- **Inside the tube, magnified**, beside the bench: a simulation may have a second half to its
  stage. It keeps no clock; the bench tells it each frame, so both show the same moment.
- **Every number can be typed**, a fork's note too, with the school set one press away. The fork
  drawn is the school fork nearest to the note.
- **More, at the panel's foot**, closed until asked for: what to show on the apparatus and its
  parts, every reading, why it happens, and Where the model breaks (ModelBreaks board).
- **The shelf.** A simulation's name opens a shelf of all of them, with a search and topics. It is
  the same component as the experiments' shelf (`apps/web/src/app/_shelf`).

## A new simulation

It gives one definition (`Simulation` in `_screen/types.ts`) and is listed in
`_landing/simulations.ts`; the page, the shelf and the menus follow. `simulation-catalogue.test.ts`
fails for one without a question, a card, three things to find that are open at the start, a graph
its point lies on, or its own words for the tour.

## Consequences

- `packages/physics` gains `airWaves`, the wave going down the tube and the one coming back. It is
  checked against the standing wave and against the independent Python model.
- The string opens at 60 cm and the tube at 13 cm of air, not in resonance. Links made before still
  open on their own set-up.
- The three `*.why` explanations, the readings and the walks are unchanged.
- The tab indicator, and its microinteraction tests, went with the bottom sheet.
