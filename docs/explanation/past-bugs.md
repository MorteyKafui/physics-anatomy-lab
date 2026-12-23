# Every bug, as the rule it broke

A test that repeats one bug catches that bug. A test of the rule it broke catches its relatives too.
This page takes each bug fixed in this repository and names the rule, the pull request that fixed
it, and the test that now holds the rule. A **property** test tries random cases (fast-check); a
**regression** test checks the one thing, where a property cannot fit.

To make the table, all 247 commits to 23 December 2026 were read: the 22 whose title is a fix, and
the fixes inside features. "Seen to fail" means the bug was put back in today's code and the test
failed.

## Rules a property test holds

| Bug                                                                                    | Fixed in                                                            | Rule                                                                                          | Test                                                | Seen to fail                                  |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------------------------- |
| The bench clock went a few milliseconds below 0, and the heat model crashed the page   | [#245](https://github.com/MorteyKafui/physics-anatomy-lab/pull/245) | Bench time never runs back or jumps, whatever times the browser gives its frames              | `apps/web/test/past-bugs.test.ts`                   | Yes                                           |
| A blank exam script earned marks for a key not left closed and an eye not off the axis | [#236](https://github.com/MorteyKafui/physics-anatomy-lab/pull/236) | Pressing about without doing any work earns nothing, in all six exams                         | `apps/web/test/past-bugs.test.ts`                   | Yes, in the marking                           |
| A typed-in table with no readings earned marks for how they were taken                 | [#236](https://github.com/MorteyKafui/physics-anatomy-lab/pull/236) | With no readings, those marks are 0 whatever else is on the script                            | `packages/experiments/test/past-bugs.test.ts`       | Yes                                           |
| "Plot a graph" ticked itself with nothing tabulated                                    | [#234](https://github.com/MorteyKafui/physics-anatomy-lab/pull/234) | No goal for a table, a graph or a result ticks without a results table                        | `apps/web/test/past-bugs.test.ts`                   | Yes                                           |
| Fix it for me refused to swap a meter's leads, as if it would short the cell           | [#198](https://github.com/MorteyKafui/physics-anatomy-lab/pull/198) | Each action is judged on the bench the ones before it left, in Ohm's law and both lens labs   | `packages/experiments/test/past-bugs.test.ts`       | Yes, all three                                |
| The Ohm's law coach stopped after one set of readings, so there were no means          | [#204](https://github.com/MorteyKafui/physics-anatomy-lab/pull/204) | In whatever order readings are taken, every place is asked for twice, and the coach stops     | `packages/experiments/test/past-bugs.test.ts`       | Yes                                           |
| Timing one length three times left every other length without a mean                   | [#245](https://github.com/MorteyKafui/physics-anatomy-lab/pull/245) | A mean is of the repeats taken, once there are two, and is never then marked wrong            | `packages/analysis/test/past-bugs.test.ts`          | Yes                                           |
| The graph's axis offered one starting value twice                                      | [#193](https://github.com/MorteyKafui/physics-anatomy-lab/pull/193) | Each starting value is offered once, in order, with the present one among them                | `packages/analysis/test/past-bugs.test.ts`          | Yes                                           |
| A cross half a small square from its place was called misplotted                       | [#16](https://github.com/MorteyKafui/physics-anatomy-lab/pull/16)   | A cross within the paper's tolerance is right; one twice as far is not                        | `packages/analysis/test/past-bugs.test.ts`          | Yes                                           |
| 9.996 to three figures was written 10.00                                               | [#6](https://github.com/MorteyKafui/physics-anatomy-lab/pull/6)     | A value that rounds up to a power of ten keeps the figures asked for                          | `packages/analysis/test/past-bugs.test.ts`          | Yes. The older property test did not catch it |
| r² came out above 1 for values near 10⁻¹⁶²                                             | [#15](https://github.com/MorteyKafui/physics-anatomy-lab/pull/15)   | r² is from 0 to 1 however small or large the values                                           | `packages/analysis/test/past-bugs.test.ts`          | Yes                                           |
| °C was read as degrees of angle times coulombs                                         | [#57](https://github.com/MorteyKafui/physics-anatomy-lab/pull/57)   | Every unit written out and read back is the same unit                                         | `packages/analysis/test/quantity.test.ts`           | Yes                                           |
| The sharp image could not be found for some lenses                                     | [#87](https://github.com/MorteyKafui/physics-anatomy-lab/pull/87)   | Every seed's lens is within 2% of 15.0 cm, and gives an image on the bench at every place set | `packages/experiments/test/converging-lens.test.ts` | The bug was in a browser test                 |
| The step model assumed too little, and a student could step back and forth for ever    | [#10](https://github.com/MorteyKafui/physics-anatomy-lab/pull/10)   | A student who keeps working reaches the report                                                | `packages/engine/spec/GuidedSteps.tla`, by TLC      | Not a bug in the lab                          |

## Rules only a browser can check

A property test has no layout, focus or page to look at, so these are regression tests. Where the
rule covers several screens, the test visits each of them.

| Bug                                                                                                                     | Fixed in                                                            | What is checked                                                                       | Test                                | Seen to fail      |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ----------------------------------- | ----------------- |
| Leaving the sonometer threw as it put its moving parts back                                                             | [#191](https://github.com/MorteyKafui/physics-anatomy-lab/pull/191) | All three simulations can be left and opened again with no error and every part there | `e2e/tests/past-bugs.spec.ts`       | Yes               |
| The buttons under a number box jumped as it was left, so a press landed on the next one                                 | [#198](https://github.com/MorteyKafui/physics-anatomy-lab/pull/198) | Nothing on the bench's panel moves when the box is left                               | `e2e/tests/past-bugs.spec.ts`       | Yes               |
| A link pressed just after a control in a simulation did nothing: the address, following the control, cancelled the move | This pull request, found while writing these tests                  | The move is made, and Back returns to the set-up as it was left                       | `e2e/tests/past-bugs.spec.ts`       | Yes               |
| A simulation left just after a change wrote its set-up on the next page's address: `/simulations?m=100&k=25`            | CI on `main`, 23 December 2026                                      | Nothing is written once the address is another page's                                 | `e2e/tests/past-bugs.spec.ts`       | Yes               |
| A hidden label gave the page a second scrollbar                                                                         | [#246](https://github.com/MorteyKafui/physics-anatomy-lab/pull/246) | Every lab, exam and simulation has no scrollbar of its own                            | `e2e/tests/one-scrollbar.spec.ts`   | When it was fixed |
| A lens holder slid back and forth under a wobbling hand                                                                 | [#204](https://github.com/MorteyKafui/physics-anatomy-lab/pull/204) | Every holder moves one way while the pointer does                                     | `e2e/tests/lens-drag.spec.ts`       | When it was fixed |
| A wrong build was not counted as a try, so the coach never offered to fix it                                            | [#189](https://github.com/MorteyKafui/physics-anatomy-lab/pull/189) | The coach offers Fix it for me from the second try                                    | `e2e/tests/lab.spec.ts`             | No                |
| A unit typed straight after its value lost the value                                                                    | [#16](https://github.com/MorteyKafui/physics-anatomy-lab/pull/16)   | A value and its unit typed quickly are both kept                                      | `e2e/tests/lab.spec.ts`             | No                |
| Checkboxes, switches and radios had no name until the page's code ran                                                   | [#147](https://github.com/MorteyKafui/physics-anatomy-lab/pull/147) | A control with an id points at its label, and a blank name does not count             | `packages/ui/test/label-id.test.ts` | Yes               |

## Found in this round of work

Their tests are in the pull requests that fix them.

| Bug                                                                                                                                                | Fixed in                                                            | Rule                                                                            | Test                                                 |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------- |
| A panel that failed to load once never loaded                                                                                                      | [#248](https://github.com/MorteyKafui/physics-anatomy-lab/pull/248) | A failed panel is asked for again                                               | See the pull request                                 |
| Benches, readouts and messages moved the page as they arrived                                                                                      | [#248](https://github.com/MorteyKafui/physics-anatomy-lab/pull/248) | Every lab and simulation opens without shifting                                 | `e2e/tests/steady-layout.spec.ts`                    |
| Focus was lost when the focused button went away                                                                                                   | [#249](https://github.com/MorteyKafui/physics-anatomy-lab/pull/249) | Focus is never left on the page itself                                          | `e2e/tests/keyboard.spec.ts`                         |
| A mixture poured a day ago drew 86,400 points                                                                                                      | [#250](https://github.com/MorteyKafui/physics-anatomy-lab/pull/250) | A trace has at most 257 points, first and last among them, however long it runs | `apps/web/test/mixtures-trace.test.ts`               |
| A file with a huge seq lost the order of new events; negative step times; an exam handed in before it began; Undo refused; the outlier check threw | [#252](https://github.com/MorteyKafui/physics-anatomy-lab/pull/252) | See `invariants.md` there                                                       | `packages/engine/test/invariants.test.ts` and others |
| A half-drawn line was kept when the student went back to plotting                                                                                  | [#252](https://github.com/MorteyKafui/physics-anatomy-lab/pull/252) | A line half drawn is let go                                                     | `e2e/tests/lab.spec.ts`                              |
| The coach's cards in both mixtures labs said "Row {row}" instead of the row's number                                                               | [#264](https://github.com/MorteyKafui/physics-anatomy-lab/pull/264) | A card about a row names it, from the one card every lab shares                 | `e2e/tests/method-of-mixtures.spec.ts`               |

## Bugs with no test

- **Code that is gone.** The teacher site, sign-in, sync and the tutor (pull requests 136 to 144 and
  162, and fixes inside 89, 90, 93, 96 and 97) were removed by ADR 0050. There is nothing left to
  test.
- **Fixed where the code cannot tell.** Timings were once written to two places whatever the
  stopwatch showed. The stopwatch shows two places, so putting the bug back changes nothing.
- **Tests that raced, dependencies and CI.** Pull requests 1, 39, 87, 168, 177 and 179. CI runs with
  no retry since 87, so a race shows itself.
- **How a figure looks.** Colours, art that did not fit its tile, a part drawn in front of another
  (207, 195 and fixes inside the apparatus pull requests). The Anatomy audit checks the order parts
  are painted in; the rest is judged by eye.
