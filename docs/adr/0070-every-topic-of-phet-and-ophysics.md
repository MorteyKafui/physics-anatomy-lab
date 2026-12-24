# 0070. In time, every physics topic PhET and oPhysics have, built our way

- Status: proposed (decided by Mortey in chat, 2026-12-24; accepted when the pull request that adds this
  record is merged)
- Date: 2026-12-24
- Changes: how the [simulations roadmap](../planning/simulations-roadmap.md) chooses a topic; what
  [0065](./0065-seven-simulations-before-launch.md) leaves out
- Plan: [what the built simulations lack](../planning/simulations-gaps.md)

## Context

The roadmap took a topic only if it was on the WASSCE syllabus or in first-year university physics, and
left some topics out for good. Mortey has set a wider aim: in time, everything PhET and oPhysics have, and
our own as well, so that someone with no laboratory can still handle real apparatus.

## Decision

- **Every physics topic on PhET and oPhysics is wanted,** beside our own. We get there gradually, one
  finished simulation at a time.
- **A syllabus no longer decides** what a simulation covers. It must explain and show the physics
  correctly.
- **Built our way:** real apparatus drawn with the Anatomy kit, that you work with your hands, that sounds
  and moves as it would, and that shows where its formula breaks. We take topics, never code, pictures or
  words (decision D4).
- **The order does not change.** The 15 built are improved first, then the roadmap's 13, then the rest.
- Everything else in ADRs 0049 and 0061 holds: free, unmarked, offline, on one shared screen.

## Consequences

- "Left out" on the roadmap now means "not yet". Each of those topics needs its own place in the order,
  chosen after the 13.
- Things too small to see, such as quantum wells, have no bench to draw. How to show them honestly is
  decided before the first one is built.
- What is on those sites but is not physics, such as chord charts and card shuffling, is not included.
