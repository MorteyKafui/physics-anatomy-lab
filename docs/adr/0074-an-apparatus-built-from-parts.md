# 0074. A simulation's apparatus may be built from parts by the visitor

- Status: proposed (Mortey approved the board and asked for it to be built in chat, 2026-12-25; accepted when
  the pull request that adds this record is merged)
- Date: 2026-12-25
- Adds to: [0061](./0061-simulation-screen.md), the shared simulation screen
- Board: `design/mockups/redesign/circuit-bench.html`

## Context

Every simulation so far opens on an apparatus that is already set up: the visitor changes it with controls.
A circuit is learnt by building it, wrongly as well as rightly, so the circuit bench needs somewhere to take
parts from, places to put them, and a way back from a mistake. The shared screen had none of these.

## Decision

- **A simulation may give `build`:** a box of parts, in a strip under the stage, and a card for the part that
  is picked, over the controls. Its named set-ups come after them.
- **Parts go into places, not anywhere.** The bench is a board of posts, and a part bridges two neighbouring
  ones. So every part joins what it looks joined to, a finger is accurate enough, the keyboard reaches every
  place, and a circuit is a few letters in a share link.
- **Press, then press.** A part is pressed in the box and then its place, on the bench or in the diagram. A
  mouse can drag it instead. On the bench the arrow keys go from place to place.
- **Nothing is blocked.** A wrong circuit does what the real one would, and the words say why. Undo and Clear
  are always there.
- **On a phone the two halves of the stage stand one over the other,** and the box is held at the foot. The
  stage is not held as the page moves: the two halves and the box are more than half a phone's height.
- **What a control, a button or a graph is about may not be there.** So each may say when it is offered
  (`when`, `off`), and a button may be in the tray and change the set-up itself (`tray`, `set`).

## Consequences

- The circuit bench is the first. An optical bench or an electronics board could be built the same way.
- The shared screen has one more part to keep right, for one simulation today.
- A fuse melts at once in the model, and shorted cells keep their push. Real ones take time; the pull request
  names both for the physics reviewer.
