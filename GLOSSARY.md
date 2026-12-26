# Glossary

Use these words for these things, in code, copy and conversation. Add a term in the same pull
request that introduces it.

## Physics and measurement

- **Amplitude (θ₀).** The largest angle a pendulum swings from the vertical. Kept below 10° in
  the practical so the period does not depend on it.
- **Least count.** The smallest division an instrument can read: 0.01 s for the digital stopwatch,
  1 mm for the metre rule. It sets how many decimal places a reading carries.
- **Zero error.** The reading an instrument shows when it should read zero.
- **Oscillation (swing).** One full to-and-fro movement back to the starting position, moving the
  same way.
- **Period (T).** The time for one oscillation, in seconds.
- **Mean.** The average of repeated readings. It carries one more decimal place than the readings
  when the WASSCE tabulation rules ask for it.
- **Parallax.** A reading error from looking at a scale at an angle instead of straight on.
- **Slope triangle.** The large right-angled triangle drawn on the best-fit line to find its
  slope, with corners away from plotted points (A, B, C on the graph sheet).
- **Graph sheet.** WAEC 2 mm graph paper at its real size, 20 cm by 24 cm, either way up, on
  which the student plots in the Plot step. It downloads in colour or in black and white.
- **Scale.** What 2 cm on an axis stands for. The guide accepts only 1, 2 or 5 times a power of
  ten, and a scale should use at least half of each axis.
- **Best-fit line.** The one straight line a student draws through their points: through the mean
  point, with the points balanced on each side. It is checked against the least-squares line.
- **Calculator.** The Analyse step's calculation line, which works with units ("4π² / (4.03 s²
  m⁻¹)" gives 9.80 m s⁻²) and says how many significant figures the measured values allow.
- **Error carried forward.** Marking a later answer against the student's own earlier one, so one
  slip loses one mark: g is checked against the slope the student wrote.
- **Accepted value.** The reference value an experiment should recover, such as g at Winneba.

## The lab

- **Experiment.** One practical, such as the simple pendulum. Defined in `packages/experiments`.
  On screen the area that lists them is called **Experiments** (the header, the page at
  `/experiments`, the footer), beside **Simulations** (Mortey, 11 December 2026). Inside a lab,
  and in the plan, the work a student does is still "the practical".
- **Simulation.** A free, unmarked exploration of one piece of physics on real apparatus, such as the
  vibrating string on a sonometer: numbers to change, tools to pick up, a graph that follows and
  something to find, but no steps, coach, marks or report. Simulations are the app's second area, beside the practicals
  (ADR 0049). Not a scenario, which is a what-if variant of a practical.
- **Stage.** Where a simulation's apparatus stands, filling the screen, with its **tray** of tools at
  the foot (ADR 0061). A second half may show the hidden physics magnified, such as inside the tube.
- **Record this.** Drops the set-up on the simulation's graph as a point, to compare. Not a reading:
  nothing is marked or kept after the visit.
- **Walk.** What a simulation declares for **Where the model breaks**: a slider that takes one thing
  on the bench (the string's swing, the tube's width) from where the simple formula holds to where
  it fails, beside the full model. The formula holds while the gap is smaller than the smallest step
  the apparatus shows. "Walk" is the word in code and planning; on screen it is "Where the model
  breaks".
- **Kept.** A simulation whose page and files are all on the device, so it opens with no connection
  (ADR 0066). Opening one keeps it.
- **Singing flask.** The name on screen for the Helmholtz resonator simulation: a round-bottom
  flask driven by a loudspeaker. In code and in routes it is `helmholtz-resonator`, and the model
  is `helmholtz` in `packages/physics`.
- **Attempt.** One student's run of one experiment, from Introduction to Report.
- **Run.** What the student calls an attempt once they redo one: run 1, run 2. A redo is a new
  attempt with the same seed that keeps the earlier run's work before the step it was redone
  from; the earlier run is never changed. In code, `run.start` marks where a run came from.
- **Experiment version.** Which edition of an experiment an attempt was made with, such as 1.0.0. The
  attempt keeps it for good, and a change that would alter its results needs a new major version
  (ADR 0075). Not the data template's version, which describes the file's columns.
- **Lite mode.** The site drawn more plainly for a weak phone or little data: no soft shadows or wood
  grain, and a still homepage. The physics is the same (ADR 0076).
- **Goal.** One of the three or four things an experiment says you’ll learn, listed on its own page.
- **The lab room.** The lab's one layout (ADR 0055): the **bar** along the top with the steps, the
  **rail** down the side, the **stage**, which the bench fills, and the **guide** beside it, with the
  step's instructions, the instruments the student works and the coach's notes.
- **Shelf.** The window that lists every experiment, opened from its name in the bar or the rail. Not
  the apparatus shelf at the start of Build, where the parts are picked.
- **Your notes.** The step after Analyse: a student's own readings read back to them, with what
  helped, what cost accuracy, the reading worth taking again, and the conclusion they write.
- **Review.** The page after Analyse listing every mistake in a run with what it did to the
  result, with Compare (two runs, or a run and the right way, side by side) and redo from any step.
- **The right way.** The same bench with every step done correctly, worked out from the physics.
- **Step (stage).** One of the eight steps of an attempt: Introduction, Build, Measure, Tabulate,
  Plot, Analyse, Your notes, Report.
- **Introduction.** The first step, in four short parts beside the bench: the question and why it
  matters, one thing to try, what is on the bench, and what the student will do.
- **Bench.** The area where the apparatus is built and readings are taken.
- **Parts tray.** The parts of an experiment's apparatus, waiting to go on the bench in the Build
  step. A part goes on by dragging it, or by selecting it and then choosing where it goes.
- **Slot.** A place a part can go. A slot exists only once the part that carries it is on the
  bench (the clamp jaw comes with the boss and clamp). Taking a part off takes everything resting
  on it back to the tray.
- **Magnifier.** A lens laid over the bench or the graph sheet that shows the part under it larger,
  for small parts, fine scales and small squares. On the bench, M turns it on and off.
- **Event.** One thing that happened in an attempt (a part placed, a reading taken). An attempt is
  an append-only list of events; everything else is rebuilt from it.
- **Attempt file.** An attempt saved to a file with every one of its events, to move it to another
  device without an account or to hand it in. Importing it twice changes nothing.
- **Data template.** A blank CSV or XLSX file for one experiment, with its columns, units and the
  settings the book uses, to fill in during a real lab. Not the results table's starting layout.
- **Lab data.** Readings a student took in a real lab and brought in from a data template. Lab data
  is never an attempt: it has no events, no steps and no marks.
- **Model check.** The page that draws lab data over the model's line and gives the verdict:
  shifted, tilted or scattered, each with its cause and the precaution that would have helped.
- **Projection.** In code, one view of an attempt (the bench, the table, the current step) rebuilt
  by replaying its events in order. The same events always give the same state.
- **Results table.** The table of readings in the Tabulate step. The student starts from the
  standard table, another layout, or draws their own, and can change any of them; every column has a quantity, a unit and a role
  (setting, reading, repeat, mean, worked out by a formula, or notes), so the checks can mark any
  layout.
- **Repeat.** One of several readings of the same thing at one setting (t₁, t₂ …). Repeats are
  joined by their mean, which carries one more decimal place than they do.
- **Formula column (derived column).** A column worked out from the others by a formula the
  student writes in their columns' symbols, such as T = t / 20.
- **Audio mode.** The coach read aloud (with captions for every line), the count-along and the
  lab sounds. Off until the student turns it on. Nothing records the student's voice.
- **Count-along.** A soft beat and the count, 0, 1, 2 … 20, said at each pass while the stopwatch
  runs, so the student never loses count.
- **Coach.** The guidance panel that explains each step and responds to mistakes, in text and,
  if voice is on, aloud.
- **Finding.** What a check says about the student's work: the rule, how serious it is (error,
  warning, tip or good), the skill it is about and the rows it points at. The coach decides which
  findings to show.
- **Help level (assist level).** How much the coach steps in: Auto, Check my work, On my own.
  It can be set for each skill (setting up, measuring, tables, graphs, calculations); a skill not
  set on its own follows the overall level. Exam mode turns the coach off.
- **Symbol card.** What opens when a symbol is tapped: its name, meaning, SI unit, typical size
  and where it comes from. The card for g gives no value until feedback is read.
- **Formula card.** A formula typeset as the book prints it, with a legend of its symbols.
- **Dimension check.** Working a formula's units through, to warn when they do not balance with
  its heading, as T = t / 20 headed in m would not.
- **Mistake catalogue.** The list of known mistakes for an experiment, each with its effect on the
  result and its coaching text.
- **Snapshot.** A labelled capture of the bench, table or graph that also stores the exact lab
  state, so it can be reopened later. Auto snapshots are taken when a step is finished.
- **Notebook.** The timeline of an attempt's snapshots.
- **Labelled export.** Any downloaded figure, table or report: it carries its figure number,
  caption, legend and the Physics Anatomy mark.

## People

- **Student.** Anyone doing experiments. Nobody signs in: the site has no accounts (ADR 0050).
- **Teacher (lecturer).** Sets a practical by sending its link, or shows it on a projector.
- **What if (scenario).** A changed version of an experiment, such as the pendulum on the Moon,
  within the limits its model supports. The panel runs the real model, offline.
- **What-if attempt.** A scenario opened on the bench: an attempt in mode `what-if` that starts at
  Measure with the bench built. It is not marked and has no conclusion or report. The student's
  practice run is kept.
- **Physics reviewer.** The person who approves changes to physics models and experiment content.

## Design

- **Lyra.** The shadcn style we build on: square corners everywhere.
- **Pendulum P.** The logo: a letter P whose bowl holds a pendulum; the bob is the only
  red-orange part.
- **Exam paper.** What one experiment gives to exam mode: its question, its marking scheme and its
  part (b).
- **Sitting.** One go at an exam, from starting the clock to handing in. Each is kept with its mark.
- **Part (b).** The questions that follow the experiment in an exam. The candidate marks their own
  answers beside a model answer, and they never count in the mark.
- **Example data.** Numbers shown in a dashboard mockup or demo, always under a visible label.
