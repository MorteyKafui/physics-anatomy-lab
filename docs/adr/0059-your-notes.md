# 0059. Your notes in place of Conclude

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-22
- Board: `design/mockups/redesign/lab.html`, step 7

## Context

Conclude was one line of advice and a button. The feedback on a student's work was on another page,
Review, which few reach, and the accepted value waited there.

## Decision

The seventh step is **Your notes**: the student's own readings, read back to them. In order:

1. The result, how sure of it their points make them, and how it compares with the accepted value,
   where there is one.
2. What their method protected them from: timing many swings, spreading the readings out, a large
   rise in temperature.
3. What cost accuracy: mistakes still in the result, then the least certain reading.
4. The reading worth taking again: the point furthest from the best line, in small squares, if it
   is a square or more away and further than its own uncertainty allows.
5. What they put right on the way.
6. The conclusion, in their own words, started with the lab's sentence.

Each note about something wrong has a button that goes back to where it is put right.

**Every number is worked out** from the student's table, graph and readings. The notes are built
from the facts the report works out (`ReportFacts`), so the two cannot disagree. One builder
(`apps/web/src/app/lab/notes/build.ts`) serves every experiment. A new one gives its report and,
if its method has its own protection, one function; `notes.test.ts` goes through the catalogue and
fails without it.

**Reading the notes is reading the feedback**, so the accepted value is shown from here on.
**An exam says nothing** until the script is handed in. A what-if run has no notes, as it had no
conclusion.

The step is still called `conclude` in saved attempts and links.

## What else had to be true

- **A mistake counts if a reading has it.** Each reading keeps how it was taken. The report used to
  list a mistake as a source of error if the coach had ever raised it, even when it was put right
  before the first reading. It now asks the readings.
- **A mean is of the repeats that were taken**, once there are two. Taking one setting again used to
  widen the table and leave every other row without a mean.
- **A cross moves with its reading.** On Auto, a reading taken again has its point asked for again.
- **The latest readings count** when there are more than the table has room for.
- **The scale check knows where the line is read.** Ohm's law and the method of mixtures read their
  answer where the line meets an axis, so the way there counts as paper used: in the lab, the
  report and the exam. Before, a sheet scaled as the question asks could lose the scale mark.
- The WASSCE report gains a conclusion, before the questions, once the step is done. An exam script
  keeps to WASSCE's own sections.

The scale check changes how two exams are marked, and the notes teach physics: both need the
physics reviewer.
