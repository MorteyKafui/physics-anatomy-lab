# 0062. The homepage: today's design, made stronger

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-23
- Builds on: `Landing.dc.html` and `docs/content/redesign-brief.md`. The first redesign of the page
  was turned down: "I prefer the old homepage design"
- Board: `design/mockups/redesign/home.html`

## Context

The homepage said little about what the lab does now: exam mode had one small tile, and What if, Fix
the experiment and the revision sheets had none. Its pendulum was a flat sketch while the lab has a
real bench. The hero's bright flicker pulled the eye from the words. The footer was one line of
links.

## Decision

- **Keep the design.** The order, type, colours and the sections people know stay. Four parts are
  made stronger, and the footer.
- **The hero is its title and two buttons.** No paragraph, no slit buttons. Behind them the slits are
  one steady set of soft dots, placed by the physics, that fade slowly and glide to the next pattern
  by themselves. The pattern's own curve is drawn under them.
- **Time it yourself uses the lab's own bench**, so what a visitor pulls is what they will build.
- **Exam mode has a section**: a desk drawn with the Anatomy kit, whose clock runs the hour while the
  script fills in, beside the hour's parts. They are `EXAM_PARTS`, and its readings are the bench's.
  It leads to `/exam`, the list of every exam, not to one experiment.
- **The features grid** gains What if (a lens to move), Fix the experiment (one of the lab's own
  questions, with the model's verdicts) and Revision sheets. Exam mode's tile goes: it has a section.
- **The footer lists every place on the site** in groups, on every public page. Its topics come from
  the catalogue.
- **The page never says how many** experiments or simulations there are, and says "experiment",
  never "practical". `landing.spec.ts` checks both.

## Downloads

- Every figure is fetched as its section comes near, so the first visit keeps its 200 KB budget.
- The desk adds 25 KB to the offline pack. The PDF font library carried tables for old Chinese,
  Japanese and Korean encodings that no report uses: `scripts/trim-fontkit.cjs` leaves them out,
  135 KB compressed. The build stops if the library changes shape.

## Consequences

- `packages/apparatus/figures/exam-desk/build.mjs` draws the desk. If the hour's split or the bench's
  timing changes, `exam-desk.test.ts` fails until it is built again.
- The bob can be pulled to 32°, not 60°: any wider and it leaves the bench's drawing. The coach's
  lesson about wide swings starts at 10°.
