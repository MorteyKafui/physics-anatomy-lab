# Phase 8 audit: the first six practicals against each item

Phase 8 of `docs/planning/master-plan.md` ("A real lab for the first six practicals") ticks an
item only when all six practicals have it. This audit checks each unticked item against the
code and the end-to-end tests on `main` at `aabb331` (pull request 203), and does not take the
pull requests' own lists on trust. It was written for the close-out pull request
(`chore/phase-8-closeout`), which also fills the gaps it found.

The six: **P** simple pendulum, **O** Ohm's law and the potentiometer, **L** converging lens,
**L2** the converging lens with two pins, **M** method of mixtures, **M2** method of mixtures with
a hot solid. Lab code is under `apps/web/src/app/lab/`; tests under `e2e/tests/`.

## The matrix

"Done" gives the evidence; "Gap" says what was missing on `main`, and "Filled" says the commit in
this pull request that closes it.

| Item | P | O | L | L2 | M | M2 |
| --- | --- | --- | --- | --- | --- | --- |
| Snapshots | Done: camera and C key, a snapshot on finishing a step, the notebook (`lab-screen.tsx`, `notebook-screen.tsx`, `notebook.spec.ts`) | Gap: no camera, no notebook. Filled | Gap. Filled | Gap. Filled | Gap. Filled | Gap. Filled |
| Reset | Done (`lab-screen.tsx` `onReset`, `lab.spec.ts` "Reset and try again") | Done (`ohms-law/screen.tsx` `onReset`, PR 198) | Done (`converging-lens/screen.tsx`) | Done (`converging-lens-pins/screen.tsx`) | Done (`method-of-mixtures/screen.tsx`) | Done (`method-of-mixtures-solid/screen.tsx`) |
| Step back | Done: in the shared frame for every practical (`lab-frame.tsx` `FrameHeader`) | Done (frame) | Done (frame) | Done (frame) | Done (frame) | Done (frame) |
| Pause and speed | Done (`use-bench-clock.tsx`) | Gap: the key-closed timer, polarisation and needles run on the wall clock. Filled | Not applicable: nothing on the lens bench runs in time; the image forms the moment a holder stops (see note 1) | Not applicable, as L | Gap: the mixing and the thermometer run on the wall clock. Filled | Gap: the solid's move and the minute readings run on the wall clock. Filled |
| Anatomy figure, Labels switch, lettered key | Done (`packages/apparatus/figures/pendulum`, PRs 170, 176) | Done (`figures/ohms-law/build.mjs`, PR 198) | Done (`figures/converging-lens/build.mjs`, PR 201) | Done (same figure, PR 201) | Done (`figures/method-of-mixtures/build.mjs`, PR 203) | Done (same figure, PR 203) |
| Same figure everywhere: cards, landing demos, reports, sheets, snapshots | Done (`experiments/catalogue.tsx`, `_landing/anatomy.tsx`, `report/drawings.tsx`) | Done (PR 199: card, page, report, sheets; snapshots now in the notebook) | Done (PR 202) | Done (PR 202) | Done (PR 203) | Done (PR 203) |
| Landing hero bench shows P, O, L | Out of date: the hero bench came off the landing in PR 193 (note 2) | | | | | |
| Part cards and Meet the apparatus, with an exploded view | Done (`meet-apparatus.tsx`, PR 181) | Done: the pieces come apart as the parts do (`figures/ohms-law/build.mjs`, "Each piece's way out", PR 199), not in drawing order as PR 198 left it | Done (`lens/meet.tsx`, PR 201) | Done (PR 201) | Done (`mixtures/meet.tsx`, PR 203) | Done (PR 203) |
| Shelf with things not needed | Done (`apparatus-shelf.tsx`) | Done (`ohms-law/shelf.tsx`: rheostat, galvanometer, bulb) | Done (`lens/shelf.tsx`) | Done (`lens/shelf.tsx`) | Done (`mixtures/shelf.tsx`) | Done (`mixtures/shelf.tsx`) |
| A coach that unsticks | Done (`lab.spec.ts` "marks a wrong action … fixes it from the second try") | Done (`ohms-law-beginner.spec.ts`, wrong lead fixed twice) | Done (`converging-lens.spec.ts` "Show me rings the place, and Fix it for me focuses") | Done (`converging-lens-pins.spec.ts` "parallax left is caught at once") | Done (`method-of-mixtures-beginner.spec.ts`) | Done (`method-of-mixtures-beginner.spec.ts`) |
| Guided measuring | Done (`READING_PLAN`, five lengths timed twice) | Gap: the coach named only the first set of six readings; the book takes a second set with PJ decreasing (note 3). Filled | Done (`converging-lens-guide.ts`) | Done | Done (`method-of-mixtures-guide.ts`) | Done |
| Precise controls | Done (length control) | Done (jockey, PR 198) | Done (lens, screen, gauze; "lands exactly on 20.0 cm") | Done (lens, search pin, tips, eye) | Done (measuring cylinder) | Not applicable: nothing is set to a value. Weighing, filling "about half full" and each minute's reading are single actions |
| Skill drill before first use | Done: stopwatch and rule (`drills/skill-drill.tsx`) | Done: meter (`ohms-law/drill.tsx`, PR 199) | Done: scale without parallax (`lens/drill.tsx`, PR 202) | Done (PR 202) | Done: thermometer (`mixtures/drill.tsx`, PR 203) | Done (PR 203) |
| Exploration moved to Simulations | Done for all six: no practical has an explore mode, and the Simulations area exists (`app/simulations`, Phase 9 items ticked) | | | | | |
| Real-lab feel: sounds, jitter, stopwatch, safe failures | Done: stopwatch, swish, count-along; wide swing is a safe failure | Gap: no lab sounds (needles jitter, backwards meter kicks, short blocked). Filled | Done: slide and tick sounds (PR 202), blur, parallax | Done | Done: swish and slide (PR 203) | Done: clock, sounds (PR 203) |
| Beginner run, Question to Report on Auto, in CI | Done (`beginner.spec.ts`) | Done (`ohms-law-beginner.spec.ts`) | Done (`converging-lens-beginner.spec.ts`) | Done (same spec) | Done (`method-of-mixtures-beginner.spec.ts`) | Done (same spec) |
| Procedure checked against the WASSCE guide and lab manual | Done (below) | Disagreed: fixed (note 3) | Done (below) | Done (below) | Done (below) | Done (below) |
| Real lab colours, line drawing a switch away, zoom and pan | Done (PR 194) | Done (PR 198) | Done (PR 201) | Done (PR 201) | Done (PR 203) | Done (PR 203) |
| Five people who know no physics complete each practical unaided | Not done: needs real people | | | | | |

### Notes

1. **Pause and speed on the lens bench.** Pause and speed slow or stop what runs in time: the
   swing and the stopwatch, the cell's polarisation and the needles, the mixture settling and
   the mercury rising. On the optical bench nothing does: an image forms, or does not, the moment
   a holder stops, and the two-pin view changes only when the eye moves. A pause that changes
   nothing would mislead, so the lens labs keep reset and step back and leave pause and speed
   out. This pull request ticks the item on that reading; Mortey decides whether he agrees.
2. **The landing hero bench item** describes a bench that came off the landing page on
   10 December 2026 (PR 193). It needs rewording in the Claude Doc, not here.
3. **Ohm's law, the second set.** The lab's own instruction (`experiments.ohms-law.measure.why`),
   the standard table (two readings of I and V at each position, and their means), the exam
   rubric ("means of I and V", `docs/content/ohms-law-brief.md`) and the e2e test "two sets of
   readings" all follow the book: PJ increasing, then decreasing. The coach's guided plan
   (`OHMS_LAW_READING_PLAN`) named only the first six readings, so a beginner on Auto finished
   with one set and no means. The plan now names all twelve, in the book's order.

## Each procedure against the guidance

The WASSCE practical book and the level-200 lab manual are private scans (ADR 0012) and are not
in the repository. Each experiment's approved brief paraphrases its procedure and records every
place the lab departs from the book, with the physics reviewer's decision. The check compares
the lab's question, instructions and the coach's reading plan with that brief, and with the
master plan's WASSCE rules (a lettered diagram, readings to the least count, precautions).

| Practical | Guidance | The lab | Result |
| --- | --- | --- | --- |
| P | Five lengths across the range, each timed twice over 20 oscillations, swing under 10°, T² against l, g from the slope | `simplePendulum` (20 swings, 8°), `READING_PLAN` (0.400 to 1.000 m, two timings each), the question text | Agrees |
| O | Experiment 115: off the wire, then PJ = 40 to 80 cm; the book's table takes PJ up and then down, and the rubric marks the means; I against V, slope and V at I = 0. Approved changes: dry cells, finer meters | Question text and table agree; the coach's plan named one set only | Disagreed; fixed in this pull request |
| L | Experiment 95: u = 20.0, 25.0, 30.0 and 40.0 cm, with 35.0 cm from the worked solution (approved, brief "Positions"); sharp image on the screen; 1/v against 1/u; f = 2 ⁄ (m₁ + m₂) | `objectDistances` [20, 25, 30, 35, 40] cm, the question and instructions | Agrees |
| L2 | Experiment 96: x = 20, 30, 40 and 50 cm; search pin at no parallax; xy against (x + y), f from the slope | `lensPins.objectDistances`, the question and instructions | Agrees |
| M | Experiment 62: 50 cm³ at 65 °C into V = 40, 50, 60 and 70 cm³ (decision 1, without the worked table's 80 cm³), lagged and covered, stirred, highest temperature; V against 1/T | `methodOfMixtures` (`volumes`, `hot`), the question and instructions | Agrees |
| M2 | Experiment 64: weigh the solid, the calorimeter empty and half full; the solid steady in boiling water, moved quickly, covered, stirred, read every minute until steady; c from the heat balance, no graph in the book (the lab's θ against t is the approved addition, decision 9) | `hotSolid`, the question and instructions, the minute plan in `method-of-mixtures-guide.ts` | Agrees |

A reviewer with the scans should still read each lab's instructions against the book's pages
once; this check can only see the repository's paraphrase of them.
