# 0060. Exam mode: the question beside the bench, and an exam for every experiment

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-22
- Replaces part of: the board `Exam.dc.html`, and the exam's Introduction in ADR 0057
- Board: `design/mockups/redesign/exam.html`

## Context

Exam mode was hard to find: a link inside the Explanation tab, and an icon. The question was shown
before the clock started and then only again as the first step. The paper asked for part (b), but
there was nowhere to answer it: the questions came after the hand-in, as "likely follow-ups". The
two precautions, which are marked, had to be written on the report's page.

## Decision

- **Every exam is on one page**, `/exam`, in the site's bar and footer. It lists the catalogue, by
  topic, as the experiments' page does, so it grows with it. Each experiment's exam also shows the
  others in a row.
- **The question stands beside the bench** at every step, and can be put away. Where there is no
  room for it (under 1280 px) it waits behind a button.
- **An exam has six steps**: Build, Measure, Tabulate, Plot, Analyse, Part (b). It has no
  Introduction, since the question is always there, and no notes, since nothing is said about the
  work until it is handed in.
- **Part (b) is a sheet, open at any time**, with the two precautions and the questions that follow
  the experiment. The precautions are marked with the script.
- **An exam gives nothing away.** No checklist ticks itself, no message says the set-up is right or
  wrong, and nothing says when an image is sharp, parallax is gone or a thermometer has reached its
  highest. Those are what is marked. The bench still shows them, for the candidate to judge.
- **The candidate marks part (b)** after the hand-in, beside a model answer. No rule here can mark
  a sentence fairly, and there is no server to ask one (ADR 0050). It never counts in the mark.
- **The script** says what lost most marks and goes to practise that step.
- **Every sitting is kept** on the device with its mark, and its script can be opened again.

## An exam for every experiment

An experiment gives one file, its paper (`apps/web/src/app/lab/exam/papers/<id>.ts`): the question,
the marking scheme and part (b). The pages, the clock and the sheets are shared.
`exam-papers.test.ts` goes through the catalogue and fails for an experiment without one, or with a
number or a word missing. Practice does not download a marking scheme.

## Saved work

- What is written in part (b) is kept as sections of the attempt's report, `answer-<question>`.
  Whether they had it is an `exam.mark-part-b` event, taken only after the hand-in.
- A script is still marked on the events up to the hand-in, so nothing done later changes it.
- An exam that was running when this arrived carries on at its step, and gains the new sheet.

## Consequences

- The marks and the marking schemes have not changed. The questions and model answers are the ones
  the physics reviewer has already seen.
- The page's address for each exam is the same as before.
