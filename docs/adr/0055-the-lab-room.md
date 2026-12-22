# 0055. The lab room: one bar, a settings window, a shelf, and a bench that fills the screen

- Status: accepted (Mortey, 2026-12-22, in chat: "Go ahead" on the redesign plan; merging the pull
  request that adds this record accepts it)
- Date: 2026-12-22
- Replaces parts of: the boards `StepCamera.dc.html` (approved 2026-12-17), `LessonDetails.dc.html`
  and `GoodBadLabels.dc.html` (approved 2026-12-18), and `LabOpen.dc.html`
- Boards: `design/mockups/redesign/` (the lab, the simulations, exam mode and the homepage). The
  plan and its build order are in `docs/planning/redesign-plan.md`

## Context

Mortey reviewed the running lab and marked 19 things. The bench had to share the screen with a
header, a list of goals, a row of readings and a step strip: 318 px of bars on a 1918 × 890 window.
It also opened zoomed in on part of the apparatus, so the base of the pendulum was cut off, and the
stopwatch lay over the stand. Several features had been added one at a time, each approved on its
own board, and together they left the apparatus the smallest thing on the screen.

## Decision

In every experiment, now and later, because all of them share one frame:

- **One bar** above the bench: the experiment's name, its steps, Exam mode, the camera, and a
  button that puts the guide away.
- **The bench fills the stage**, whole, at 100%. The view no longer moves to each step's parts: only
  the student zooms. Only close-ups of an instrument (a dial, the image, the thermometer) are laid
  on the stage, in the corner the drawing leaves empty.
- **What the student works with is in the guide** beside the bench: the stopwatch, the lengths, the
  cylinder, the readings, and the coach's note on a wrong move.
- **A settings window**, opened from a cog in the rail: help level, help per skill, sound,
  uncertainties, labels and the share link.
- **An experiment shelf** in place of the menu: every experiment with its picture, search, a button
  for each topic, and how far the student is. It lists the catalogue, so a new experiment is on it.
- **A slider under every number box**, beside typing it and stepping it.

These go, from all experiments and simulations: the playback speed, the step camera with its
caption and Replay, the You'll learn list with its ticks and notes, the time on each step and the
total, the Tricky badge in the step strip (the card in the guide stays), and the line drawing
switch. The exam diagrams stay, and so do black-and-white graphs and printed sheets.

## Consequences

- A visitor who had the line drawing on sees real colour. A run left at half or double speed
  returns to normal speed; the time it has kept does not change.
- The record of what was right when each step was finished is still written in the attempt
  (`lesson.step`). Nothing shows it for now: the Your notes step, later in the plan, is built on it.
- `AGENTS.md`'s bar does not move: someone who knows no physics finishes each experiment on Auto.
  The beginner tests still walk all six.
- A new experiment gives the frame its bench, its instruments and its words. It does not lay out a
  page of its own.
