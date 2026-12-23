# 0069. No button to keep simulations offline

- Status: proposed (Mortey asked for the button and its line to go, in chat, 2026-12-23; accepted when
  the pull request that adds this record is merged)
- Date: 2026-12-23
- Changes: the part of [0066](./0066-simulations-offline-by-topic.md) that let the Simulations page keep a
  topic, or every simulation, at once. The rest of 0066 stands.

## Context

Under its cards the Simulations page had a button, "Keep every simulation offline", and a line saying that
a simulation stays on the device once opened. Mortey asked for both to be removed.

## Decision

- The button and the line are gone, for all simulations and for a topic.
- A simulation is still kept once it is opened, as before.
- A visitor with no connection who asks for one that is not kept still comes to the Simulations page, which
  tells them why. Nobody else sees a word about it.

## Alternatives considered

- **Remove that message too.** Rejected: the visitor would land on another page than the one they asked for,
  with no reason given.

## Consequences

- To have several simulations ready for a lesson with no connection, open each one once beforehand.
