# The rules the lab relies on

The code depends on many rules that nobody had written down: a reading is never lost, a mark is never
below 0, bench time never runs back. This page lists them, says where each one lives, and says how
far it can be trusted. It follows from the plan's "Proven, not hoped".

Each rule has one of four results. A passing test is never called a proof.

- **Proved.** A theorem prover (Z3, or SymPy for the algebra) shows there is no case that breaks
  the rule, over every value. The proof is of the rule as restated in
  [`validation/pa_validation/invariants.py`](../../validation/pa_validation/invariants.py), in real
  numbers. It does not cover a slip in copying the code, or rounding in floating point; the property
  tests run the real code for that. Each proof that leans on a guard is also run without it, and must
  then fail.
- **Bounded.** Every state of a small model is checked: TLC on
  [`GuidedSteps.tla`](../../packages/engine/spec/GuidedSteps.tla) with two readings, and
  `steps.test.ts` on the code with the same commands.
- **Tested.** Hundreds of random cases passed (fast-check). This is evidence, not proof.
- **False.** There is a counterexample. It is fixed here, or listed with what it would take.

The property tests are `invariants.test.ts` in `packages/engine`, `packages/analysis` and
`packages/experiments`. A rule that is false today is a `test.failing` there: it holds the
counterexample, and the suite complains once the rule becomes true. Line numbers are from the day
this page was written; the name beside each is what to search for.

## Event log and saved attempts

| Id  | Rule                                                                                  | Where                                                    | Result                                                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| L1  | Two different events are always in one order, and the order is transitive             | `packages/engine/src/events/types.ts:62` `compareEvents` | Proved, for events with different ids                                                                                                                                                                                      |
| L2  | Two devices that swap events end with the same list, in whatever order they swap      | `indexeddb-store.ts:104`, `memory-store.ts` `merge`      | Tested (`events.test.ts`), given L5                                                                                                                                                                                        |
| L3  | A new event goes above every seq held                                                 | `memory-store.ts:44`, `indexeddb-store.ts` `append`      | **False, fixed.** After a file with seq 9007199254740991, the next two events shared one seq and lost their order. A file's seq is now at most 10¹² (`validate.ts:30`)                                                     |
| L4  | A damaged log never makes a replay throw, and an event never changes an earlier state | every `Projection` in `packages/engine`                  | Tested                                                                                                                                                                                                                     |
| L5  | One event id always means one event                                                   | `merge`, both stores                                     | **False** for an edited file: with id e0 holding 1 on one device and 2 on the other, each keeps its own for ever. Ids are random, so it takes a file changed by hand. Not fixed                                            |
| L6  | A redo rebuilds the bench as it was                                                   | `runs/runs.ts:46` `redoEvents`                           | **False.** The copied events all get the time of the redo. An Ohm's law key closed for five minutes counts as closed for none, so the "key left closed" mistake disappears and the cell is fresh. Needs a decision (below) |
| L7  | A command the lab accepts takes effect                                                | `apps/web/src/app/lab/use-attempt.ts:244` `dispatch`     | **False** with two tabs open. Both delete reading r1; the second is told it worked, and the replay skips it. Nothing is lost                                                                                               |
| L8  | An attempt that is opening ends open, or says why not                                 | `use-attempt.ts:215`                                     | **False.** Where the browser refuses IndexedDB, the loader turns for ever. Not fixed here: it needs words and a place on screen                                                                                            |

## Steps and coach

| Id  | Rule                                                                             | Where                                      | Result                                                                                                                                                                                 |
| --- | -------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | Exam mode never shows a hint                                                     | `packages/engine/src/steps/machine.ts:147` | Proved for any number of readings and commands; bounded in code                                                                                                                        |
| S2  | No reading is lost: each one recorded is kept or deleted, never both             | `machine.ts:133`, `:139`                   | Proved likewise; bounded in code                                                                                                                                                       |
| S3  | The accepted value stays hidden until the analysis is done and the feedback read | `machine.ts:155`                           | Proved likewise; bounded in code                                                                                                                                                       |
| S4  | Finished steps never become unfinished                                           | `machine.ts:122`                           | Proved; bounded in code                                                                                                                                                                |
| S5  | A step opens only when every step before it is finished                          | `machine.ts:76` `frontier`, `:117`         | Proved; bounded in code                                                                                                                                                                |
| S6  | A report can always be reached                                                   | `GuidedSteps.tla` `ReachesReport`          | Bounded: two readings, and a student who keeps working                                                                                                                                 |
| S7  | Readings stay in the order they were taken                                       | `machine.ts:139`                           | **False.** Take r1 and r2, delete r1, restore it: r2, r1. No screen restores a reading today, so the comment was put right instead                                                     |
| S8  | A finished Measure step has a reading                                            | `machine.ts:122`, `:133`                   | **False.** Finish Measure, then delete the reading: the report opens with none. Exams already give no marks for it (pull request 236). Left as it is, since deleting must stay allowed |
| S9  | Time spent on a step is never negative                                           | `runs/summary.ts:47`                       | **False, fixed.** With the device's clock set back 5 s, Build took −5 s                                                                                                                |

## Clocks and scoring

| Id  | Rule                                                                                                                                                               | Where                                                                       | Result                                                                                                                                                                          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1  | Bench time never runs back                                                                                                                                         | `packages/engine/src/clock/clock.ts:40` `benchTime`                         | Proved across any two changes of the clock; tested in code                                                                                                                      |
| C2  | A script is never handed in before its exam began                                                                                                                  | `exam/exam.ts:77`                                                           | **False, fixed.** With the clock set back it was in 9 ms before it started                                                                                                      |
| C3  | Exam events count only in exam mode                                                                                                                                | `exam/exam.ts:67`                                                           | **False.** The projection does not see the mode, so `exam.start` in a guided attempt starts a clock. `decideExam` refuses to write one, and no screen reads it there. Not fixed |
| M1  | Every mark is from 0 to what it is out of, a lost mark says why, the total is fixed (24 for the pendulum, 25 for the rest), and one more mistake never earns marks | `packages/experiments/src/exam-marks.ts:11`, `:69`, and the six `*-exam.ts` | The two-mark rules are proved; whole scripts are tested                                                                                                                         |
| M2  | The exam's parts fill the hour, and the time left never grows                                                                                                      | `pendulum-exam.ts:32` `examClock`                                           | Tested                                                                                                                                                                          |

## Tables and graphs

| Id  | Rule                                                                        | Where                                            | Result                                                                                                                     |
| --- | --------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| T1  | What the table accepts, a replay applies, and Undo can put it back          | `packages/engine/src/table/table.ts:151`, `:188` | **False, fixed.** A row with an empty id was accepted, and Undo then refused the whole table. The lab never makes one      |
| G1  | What the graph accepts, a replay applies, and nothing is drawn without axes | `graph/graph.ts:82` `decideGraph`                | Tested                                                                                                                     |
| G2  | A suggested axis has an accepted scale and holds every value                | `packages/analysis/src/graph.ts:90`              | Tested                                                                                                                     |
| G3  | A line carried on to an axis keeps its slope                                | `graph.ts:133`                                   | Proved; tested in code                                                                                                     |
| G4  | A line half drawn belongs to the tool that began it                         | `apps/web/src/app/lab/graph-panel.tsx:998`       | **False, fixed.** Choosing a row left the first end of a line on the graph, and the next press finished a line nobody drew |

## Figures, units and fits

| Id  | Rule                                                                                    | Where                                                      | Result                                                                                                                                                  |
| --- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Rounding keeps the order of two values, and the lab accepts the value of its own answer | `packages/analysis/src/sigfigs.ts:59`                      | Tested                                                                                                                                                  |
| F2  | The lab's own answer has the figures the lab asks for                                   | `sigfigs.ts` `canHaveFigures`, `quantity.ts` `checkAnswer` | **False, fixed.** Copper's 390 J kg⁻¹ K⁻¹ is written to three figures and was read as two                                                               |
| F3  | Rounding is the same either side of zero                                                | `sigfigs.ts` `toSigFigs`                                   | **False, fixed.** 4150 went to 4200 and −4150 to −4100                                                                                                  |
| Q1  | The lab accepts the size of the uncertainty it worked out itself                        | `uncertainty.ts:108`                                       | Tested                                                                                                                                                  |
| Q2  | 0.196 is quoted in a form the lab accepts                                               | `uncertainty.ts` `quotedUncertainty`                       | **False, fixed.** It became 0.20, two figures where the rule asks for one                                                                               |
| Q3  | 23 is quoted in a form the lab accepts                                                  | `uncertainty.ts` `checkQuote`                              | **False, fixed.** It became 20, and the 0 was counted                                                                                                   |
| U2  | Every unit a column offers can be read in a formula                                     | `quantity.ts` `UNIT_SYMBOLS`                               | **False, fixed.** ml, l and kHz were not known, and mN was read as a metre newton                                                                       |
| U3  | A slip in units is by the same factor whichever value is right                          | `units.ts:159`                                             | Tested                                                                                                                                                  |
| R1  | r² is from 0 to 1                                                                       | `fit.ts:69`                                                | Proved for 2, 3, 5 and 8 points; tested for the rest                                                                                                    |
| R2  | No standardised residual is above √(n − 2)                                              | `fit.ts:103`                                               | Tested (`analysis.test.ts`)                                                                                                                             |
| R3  | Looking for a reading to repeat never fails                                             | `outliers.ts:30`                                           | **False, fixed.** With four of five readings at one length it threw. The coach caught that and said nothing, which is what it now says without throwing |

## Instruments and physics

| Id  | Rule                                                                                         | Where                                                                        | Result                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| I1  | A careful reading is within half a division                                                  | `packages/instruments/src/reading.ts:75`                                     | Proved; tested in code                                                                                                                    |
| I2  | The same seed builds the same apparatus, always within its tolerance                         | `instruments/src/random.ts`                                                  | Tested                                                                                                                                    |
| P1  | f found from u and v is the lens's f                                                         | `packages/physics/src/lens.ts:24`                                            | Proved                                                                                                                                    |
| P2  | No screen nearer than 4f catches a real image                                                | `lens.ts:61`                                                                 | Proved                                                                                                                                    |
| P3  | The voltmeter reads more than 0 and no more than the emf                                     | `circuits.ts:57`                                                             | Proved                                                                                                                                    |
| P4  | Resistors side by side come to less than either                                              | `circuits.ts:25`                                                             | Proved                                                                                                                                    |
| P5  | A mixture ends between its parts, and the heat given up is the heat gained                   | `mixtures.ts:47`                                                             | Proved                                                                                                                                    |
| P6  | A larger swing never has a shorter period                                                    | `pendulum.ts:57`                                                             | Tested                                                                                                                                    |
| P7  | The calorimeter's temperatures solve its three equations                                     | `calorimetry.ts`                                                             | Checked against SciPy (`validation/`)                                                                                                     |
| P9  | A hot solid's calorimeter stays between the room and boiling, and never reads above its peak | `calorimetry.ts:188`, `packages/experiments/src/method-of-mixtures-solid.ts` | Tested                                                                                                                                    |
| P10 | Whatever water the bench accepts, it has a temperature                                       | `method-of-mixtures-solid.ts` `decideSolid`                                  | **False, fixed.** 2 g less the 3 g splashed out is −1 g, and the model refused it. The bench now refuses a fill no larger than the splash |

## What the physics reviewer approves

F2, F3, Q2, Q3, U2 and P10 change what a student is told or how a script is marked. The rules they now
follow:

1. **Final zeros of a whole number (F2).** 390 may have two figures or three, so it is right
   wherever either is asked for. A number with a decimal point is counted as before: 9.8 is still too
   few and 9.810 too many.
2. **Quoted uncertainties (Q2, Q3).** One significant figure, or two if what is then written starts
   with a 1. So 0.196 is ± 0.2, 0.96 is ± 1.0, and 23 is ± 20.
3. **Halves (F3)** round away from zero on both sides.
4. **Units (U2).** Formulas and answers read ml, l, kHz and mN.
5. **The hot solid (P10).** The calorimeter needs more water than the 3 g a dropped solid splashes out.

L6 is a decision for the owner: a redo could carry each event's time from the start of the first
run. That changes what a redo of Ohm's law tells the student about the key.
