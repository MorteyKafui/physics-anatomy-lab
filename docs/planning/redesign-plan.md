# The redesign: plan and build order

Approved by Mortey on 22 December 2026 in chat, after his review of the running app. The boards are
in `design/mockups/redesign/`: open `lab.html`, `sims.html`, `exam.html` and `home.html` in a
browser. They work, and they are drawn with the app's own apparatus figures. They need a connection
for their fonts only.

Everything here is for all experiments and simulations, present and future. Each item is one pull
request.

- [x] Quick fixes: the logo's link, tips on every icon, the Keys hover, the exam faults that need no new design
- [x] The boards and the decision record (ADR 0055)
- [x] The lab room: one bar, the settings window, the experiment shelf, a bench that fills the screen
- [x] Loaders: each experiment's and simulation's own apparatus doing its own job
- [x] Introduction in place of Question, Predict removed, and Check made part of Build: eight steps
- [x] The graph: paper the size of the stage, a magnifier, help at each point; the student always plots, with "Draw it for me" when stuck. The table: layouts, own columns and formulas, across the whole stage
- [x] Your notes in place of Conclude: what went well, what cost accuracy, the reading worth taking again
- [x] Exam mode: the question beside the bench, part (b) answered and marked by the student, the script, and one page that lists every exam. A new experiment does not pass its tests without its own exam
- [x] Simulations: one screen, tools to pick up, two waves, a graph that follows, something to find
- [ ] The homepage: today's design kept, with a stronger hero, pendulum, exam section, features grid and footer
- [ ] Heavier apparatus and the sounds of the bench

## Choices Mortey made

- Pause stays, only where something moves; the playback speed goes.
- "Count a pass" is a press on the bob.
- The exam diagram stays; the line drawing goes.
- Say "experiment", never "practical", in anything a visitor reads. The words still to change are
  changed with the screen they are on.
- The homepage never says how many experiments there are.
