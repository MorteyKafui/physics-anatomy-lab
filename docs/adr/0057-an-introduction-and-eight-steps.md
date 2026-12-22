# 0057. Every experiment opens with an Introduction, and has eight steps

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-22
- Replaces part of: the board `LabOpen.dc.html` (its Question, Predict and Check steps) and
  `PartCard.dc.html`
- Board: `design/mockups/redesign/lab.html`, steps 1 and 2

## Context

An attempt had ten steps. Question gave an exam question and a wall of part cards, so a student
began with instructions and no idea why they mattered. Predict asked for a guess that nothing
later used. Check was a page that looked at the set-up after it was built, and sent the student
back to put it right.

## Decision

Eight steps: **Introduction**, Build, Measure, Tabulate, Plot, Analyse, Conclude, Report.

- **The Introduction** has four short parts, beside the experiment's own bench: the question and
  why it matters; one thing to try, with the numbers from the physics model; what is on the bench,
  each part lit as it is chosen; and what the student will do, with the words they will meet.
- **Predict is gone.** "Try it" does its job better: the student moves something and sees.
- **Check is part of Build.** Each thing to check ticks as it comes right, and Finish building goes
  on to Measure. The coach still speaks once about a mistake before letting the student go on.
- **An exam shows the question alone**, with nothing explained and nothing to try.

The lab's frame draws the Introduction, the same way for every experiment. An experiment gives a
module (`apps/web/src/app/lab/introduction/<id>.tsx`) and its words
(`@pa/i18n/introduction/<id>`). `apps/web/test/introduction.test.ts` goes through the catalogue, so
a new experiment without one fails.

## Saved work

Attempts are lists of events, and every event is kept as it was written. One saved with ten steps
still names Question, Predict and Check. The step machine reads the first two as Introduction and
the third as Build (`asStep`), so the attempt opens where its student left it, with every reading.
The same holds for its notebook pictures, a redo, and a link with `?step=check`. A saved prediction
stays in the attempt, and nothing shows it.

## Consequences

- The step rules are proved again for eight steps, by TLC and by the test that walks every state.
- Steps are numbered out of eight everywhere, including in attempts already begun.
- The bench is now on the first screen, so it loads with the lab instead of at the second step.
- What an experiment is about is taught before it starts, so its words must be right: they are part
  of a physics review, like its other copy.
