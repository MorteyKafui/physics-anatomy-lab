# 0076. Lite mode: what a weak phone leaves out

- Status: proposed (Mortey asked for it in chat, 2026-12-26; accepted when the pull request that adds this
  record is merged)
- Date: 2026-12-26
- Builds: "Lite mode" in the [gap fixes](../planning/master-plan-gap-fixes.md)

## Context

The benchmark is a low-cost phone with 2 GB of memory. Soft shadows, wood grain and the homepage's moving
demos cost work, and teach nothing. Until now only the homepage held still for a weak device.

## Decision

- **Left out:** blurs and soft shadows, the wood's grain and sheen, the homepage's moving demos, and pages
  fetched before the visitor presses.
- **Kept:** the physics, the bench's own motion, every control, the parts' real colours, and the loaders.
- **It comes on by itself** when the device reports 2 GB of memory or less, the connection is 2G or saving
  data, or a bench draws under 30 frames a second over its first five seconds of motion. A slow bench turns it on for
  that visit only.
- **It does not ask.** The gap fixes said "offered". A question over the bench would interrupt a beginner to
  save something they would not miss.
- **The student's choice wins,** in Lab settings, and is kept on the device for the whole site.
- **The offline pack is still downloaded.** It is what lets the lab work with no connection at all, which a
  student with little data needs most.

## What was measured

On the emulated benchmark phone (CPU slowed 6 times), three rounds each:

| Bench moving | Normal    | Stilling every element, as reduced motion does | As built  |
| ------------ | --------- | ---------------------------------------------- | --------- |
| Pendulum     | 53–57 fps | 29–34 fps                                      | 45–57 fps |
| Air track    | 57–60 fps | 34–39 fps                                      | 54–60 fps |

So the small decorations of the controls are **not** stilled: the rule that does it costs far more than they
do. As built, Lite mode is no faster there, because slowing the CPU does not slow the drawing of blurs, which
a weak phone's graphics chip does. **What it gains has to be measured on the real benchmark phone** (Phase 6).

## Consequences

- The timing uses the frames a moving bench draws anyway. A still bench is never redrawn to be timed. The few
  simulations that move by a loop of their own are not timed.
- No Lite mode rule may reach every element on the page.
- The switch is in the lab's settings only. The simulations have no settings window, and follow it.
