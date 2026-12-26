# Physics Anatomy — Master Plan

Nov 5, 2026 · @Kafui Mortey · Draft for approval

## Summary

**Where things stand (23 December 2026).** Physics Anatomy is the web experiments and simulations, and nothing else (ADR 0050): there are no accounts, classes, AI help, admin portal or server. Work stays on the visitor's device, the report downloads as a PDF or a Word file, and a teacher sets an experiment by sending its link.

The six experiments and three simulations are built, and the redesign of the lab, exam mode, the simulations and the homepage is finished (Phase 10). What is left needs people or accounts: the physics reviewer's approval, five people who know no physics finishing each experiment unaided, the hosting set-up, then Phase 6, hardening and the pilot.

Physics Anatomy is a virtual physics laboratory where students build an experiment from its parts, take real readings with realistic instruments, and get coached step by step until their table, graph and report are right. It has two areas. **Experiments** are six marked practicals: the simple pendulum, Ohm's law with a potentiometer, the converging lens (two ways) and the method of mixtures (two ways). **Simulations** are free exploration, starting with the vibrating string, the resonance tube and the singing flask. Both work offline. The experiments add guided coaching, an exam mode, tables, graphs and lab reports.

The working name stays **Physics Anatomy**. It matches the Anatomy drawing kit behind every apparatus figure, and "the anatomy of an experiment" says what the app does: it takes physics apart to first principles. One risk: searches for "anatomy and physiology" could bury it, so the tagline ("Physics from first principles") carries the meaning on every page.

**Decisions already made** (full log in the project's decision record):

| Area | Decision |
| --- | --- |
| Scope | The web practicals and simulations only: no accounts, classes, AI, admin portal or server (ADR 0050) |
| Areas | Experiments (marked practicals) and Simulations (free exploration), side by side (ADR 0049) |
| Prior work | Ideas and proven modules from Wavelab and Physics Bench, reviewed and rewritten, never imported as they are |
| Hosting | The site and the lab in the browser: Next.js on Cloudflare Workers via OpenNext, WAF in front, a per-request security nonce (ADR 0046). Not set up yet (Phase 0) |
| Apparatus | Drawn with the Anatomy kit to look like the real object, in real lab materials, with grain, shadows and weight (ADR 0063) |
| Look | Dark lab and light site, signature red-orange, plus a colour per physics topic |
| UI kit | Our own design system on shadcn and Base UI (Lyra style), Lucide icons |
| Steps | Eight: Introduction, Build, Measure, Tabulate, Plot, Analyse, Your notes, Report (ADRs 0057 and 0059) |
| Coaching | Guided state machine, spoken coach with captions, lab sounds, all offline |
| Tables | Generated standard table or the student's own design, with any number of repeats |
| Exports | Every image, PDF and snapshot carries the logo, name, figure number, caption and labelled parts |
| Languages | Translation-ready from day one; English first, Twi, Ga, Ewe later |
| Mockups | Claude Design canvas, approved before building |
| Code | Public repository (ADR 0037) |
| Engineering | pstack principles, tstack PR flow, Matt Pocock domain modelling and TDD |
| Print | Anatomy print pipeline: poster, drawing and explainer PDFs per experiment |

The sections run in this order: what we build and why, how the product works, how it is engineered, how a practical and a simulation are built, then the roadmap.

## Landscape and gaps

No existing tool takes a student from an empty bench to a marked lab report. PhET explores concepts, Brilliant teaches reasoning, and neither teaches the practical skills that exams mark: reading instruments, tabulating, plotting and writing precautions. That gap is the product.

| Tool | What it does well | What it lacks for this audience |
| --- | --- | --- |
| [PhET](https://phet.colorado.edu/) | Free, research-based concept sims; huge reach; translated widely | Exploration only: no procedure, no instrument least count or zero error, no tables or graph marking, no report, little feedback on what the student did wrong |
| [Brilliant](https://brilliant.org/) | Short interactive lessons, strong feedback loop, streaks and progress | Paid, online only, puzzles rather than experiments, no lab practice or data handling |
| Labster | Polished 3D virtual labs for universities | Expensive licences, heavy downloads, weak on low-cost devices, little West African curriculum |
| Algodoo, oPhysics, Walter Fendt | Free sandboxes and applets | No guidance, no assessment, dated or fragmented |
| Pivot Interactives, Vernier | Real video and sensor data | Need paid licences or hardware |
| Tracker | Real video analysis | Expert tool; steep for SHS students |

**What Physics Anatomy adds**

1. **The bench, not just the concept.** Students set up apparatus part by part, and each part matters to the result.
2. **Honest instruments.** Every reading carries least count, zero error, parallax and reaction time, so a careless student gets a believably wrong answer.
3. **The practical report as the goal.** Tabulation and graph rules (worth about 20 of 24 WASSCE marks) are coached and checked live.
4. **A coach that watches and speaks.** Guided mode notices when a student drifts off track and steps in, in text and in voice, the way Mavis Beacon corrected typing.
5. **Try it wrong, then try it right.** A student can repeat a run and compare it with the correct procedure, mistake by mistake.
6. **Exam rehearsal.** Timed papers in the WASSCE format, with likely follow-up questions.
7. **Physics for someone who knows none.** Every formula, symbol and unit explained where it appears; calculations auto-filled with the working shown until the student is ready to do them alone.
8. **Your table, your way.** A generated standard table, or one the student designs, with as many repeats as they want.
9. **Every moment captured.** Snapshots through the experiment, and every exported figure labelled, captioned and branded, ready for a report or a thesis.
10. **What-if experiments.** Change a condition, break an assumption and watch the physics respond, inside the validated model.
11. **Real apparatus you can explore.** Simulations show real-looking apparatus, real sounds and the hidden physics drawn on top, with no steps or marks.
12. **Research grade.** Seeded, reproducible runs, model cards, data with metadata, parameter sweeps and a citation.
13. **Works where schools are.** Offline, on low-cost Android phones, on a shared projector, with no account and no data collected.

## What we carry over from Wavelab and Physics Bench

The harvest is finished. Ideas from both earlier projects were reviewed, specified again and rewritten with tests, never imported; `docs/planning/harvest-review.md` records what was kept, rewritten or dropped, and why. One part is still to use: Wavelab's ripple tank, wave bench and Doppler physics, for more waves simulations after launch.

## Users and core journeys

SHS students preparing for WASSCE are the first users; every other role reuses the same bench, data tools and reports.

| User | Journey | Success looks like |
| --- | --- | --- |
| SHS student (solo) | Picks a practical, runs it on the Auto help level, fixes coached mistakes, downloads the report | A complete report with a correct table and graph, and the student can say why each precaution matters |
| Exam candidate | Opens exam mode, works to the clock, sees a marked script and likely follow-up questions | Score rises across attempts; weak areas named |
| Teacher | Sends the class a practical's link (or projects it), prints the worksheets, collects the exported reports | The class finishes on time with reports to mark |
| Lecturer | Uses the advanced level: uncertainty propagation, error bars, least-squares fit, model limits | Students quote results with uncertainties |
| Researcher or self-learner | Changes any parameter, imports real data, compares it with the model | A real data set checked against theory |
| Curious learner | Opens a simulation, or asks "what if the string stretches?" in the What if panel | Sees the physics respond, within honest model limits |

**Journeys every user shares**

- **Start:** no sign-in, ever. Every practical and simulation opens straight from its link.
- **Resume:** any unfinished attempt reopens at the exact step and readings, on or offline, on the same device.
- **Ask for help:** every step has a hint, Show me and, after two tries, Fix it for me; a short tour explains each step and stays in Help.
- **Small screen:** everything works on a phone.

## What each user would need, and whether this plan delivers it

What a complete virtual lab has to give each person to stand in for a real one, and where this plan delivers it.

| If I were a… | I would need | Where the plan delivers it |
| --- | --- | --- |
| Student who knows no physics | To never wonder what to do next; every symbol explained where it appears; calculations done with me, not for me, until I can do them | The Introduction, a guide with a single next action, cards for symbols and units, three help levels, spoken coach |
| Student preparing for WASSCE | Practice under exam conditions; to see exactly where marks were lost; likely questions on the experiment I just did | Exam mode with the WAEC time split, a marked script, and part (b) with model answers |
| Student who learns by doing it wrong | Freedom to make mistakes and see their real effect, then a fair second attempt | Allowed mistakes, Your notes, Review, redo from any step, Watch both |
| Teacher | To run a lesson for 40 students on shared or weak devices and get worksheets and reports without extra work | A link per practical, the projector theme, print sheets and revision sheets, the same seeded apparatus for everyone, reports as PDFs |
| Lecturer | Uncertainty, error propagation, least squares, model limits | The advanced layer and the What if panel |
| Researcher | Reproducible runs, clear model assumptions, raw data with metadata, figures I can publish, and a way to cite the tool | Seeded runs, a model card per experiment, CSV and JSON with metadata, branded figures, versioned experiments with a citation |
| Curious adult | To ask "what if" and see it happen, without signing up | Simulations and the What if panel, no account at all |

## Feature map

The six experiments and three simulations have the "Now" column today, unless it says otherwise. Later releases widen coverage rather than add new surfaces.

| Spec feature | Now | Later |
| --- | --- | --- |
| PhET and Brilliant features plus what they lack | Guided and exam modes, Simulations, hints | Spaced review, mastery map across topics |
| Responsive UI | Desktop first, phone usable | Tablet-specific layouts |
| Offline access | Installable PWA; practicals, simulations, sheets, audio and reports offline | Downloadable school packs for no-internet labs |
| Save work | Auto-save every step on the device | Version history per attempt |
| Download or export work | CSV, XLSX and JSON of readings; labelled PNG, SVG and PDF figures | A school's own logo beside ours on class handouts |
| Snapshots | Capture any moment, timeline in the notebook, ZIP download | Annotate snapshots |
| Anatomy paper downloads | Poster, technical drawing and explainer PDFs per experiment |  |
| Draw graph | The student plots on WAEC paper that fills the stage: scales, points, best-fit line, slope triangle, with a magnifier and "Draw it for me" | More non-linear fits |
| Perform calculations | Calculator with units and significant figures; Auto, Check my work and On my own levels | Symbolic rearrangement help |
| Own table of values | Any layout, own columns, units and formulas, any number of repeats, undo |  |
| Import data and compare | Download a template, fill it with lab readings, import, compare with the model | Import from Tracker and sensor CSVs |
| Complete lab report | WASSCE and 15-section formats, generated from the attempt; PDF and DOCX |  |
| Detailed insights | Your notes: what went well, what cost accuracy and the reading worth taking again; Review and Watch both, offline |  |
| Practise mistakes | Fix the experiment, in all six |  |
| Revise | A revision sheet for every experiment, on screen and printed |  |
| Audio coaching | Spoken coach in the browser's own voice, with captions, count-along and lab sounds | A neural voice for the scripted lines; listen mode (theory as a short audio lesson); voice answers from the student |
| Fast and performant | Budgets enforced in CI |  |
| Realistic apparatus | Anatomy figures in real lab materials, grain and shadows, zoom and pan, part cards and exploded views, in every experiment and simulation | A turnable 3D bench (Anatomy 3D, ADR 0036) |
| Simulations | Vibrating string, resonance tube, singing flask on one shared screen, with tools to pick up, a graph that follows, something to find and Where the model breaks | More topics after launch |
| Mavis Beacon coaching | Guided state machine, off-track detection, allowed mistakes, Show me, Fix it for me, retry and compare | Adaptive difficulty |
| Same experiment, many users | A practical's link gives every student the same seeded apparatus |  |
| Resume | Exact-step resume on the device |  |
| Exam practice | An exam for every experiment, listed on one page: the question beside the bench, part (b), a marked script, every sitting kept | More questions |
| Research use | Model cards, seeded runs, data with metadata, citation | Parameter sweeps, Python notebook export |
| What-if experiments | The What if panel on each practical's validated scenario model, offline |  |
| Help when stuck | Hints, Show me, Fix it for me, step tours |  |
| Monitoring and feedback | Not yet: comes with hosting | Error tracking; usage counts, once a privacy-safe service has its own decision record |
| Contributors, sponsors, partners | Pages and docs for each, credits in the app |  |
| Logo | The pendulum P and its brand set | Motion logo |
| Security | Section on security and privacy |  |

## Domain model and glossary

The model rests on one rule: **the truth and the observation are kept apart.** A physics model computes what really happens; an instrument turns that into what a student can read, with its least count, zero error and the student's own handling. Every mistake lives in that gap, so feedback can always name its cause.

| Term | What it is | Key fields |
| --- | --- | --- |
| Experiment | One authored practical, written as typed code plus Markdown text | id, level, topic, aim, theory, model, apparatus, variables, procedure, table and graph spec, analysis, precautions, questions, sources |
| Simulation | One free-exploration screen over a physics model, with no steps or marks | id, topic, model, figure, controls, layers, readouts, graph, sound, related practical |
| Physics model | A pure, deterministic function from parameters and time to true values | inputs with units, outputs, assumptions, validity limits |
| Apparatus part | A physical object on the bench | properties (length, mass), states (clamped, connected), material, the Anatomy figure that draws it |
| Instrument | A part that produces readings | range, least count, zero error, reading style (vernier, needle, digital), uncertainty model |
| Variable | A quantity the procedure controls or records | role (independent, dependent, controlled), symbol, unit, suggested values |
| Setup | The student's arrangement of parts | positions, connections; checked by setup rules |
| Reading | One observed value | instrument, what was displayed, what the student recorded, unit, conditions; the true value stays hidden |
| Trial | Readings for one value of the independent variable | repeats (increasing, decreasing, mean), derived columns |
| Results table | The student's table | headings, units, decimal places; checked against the tabulation rules |
| Graph | The student's plot | axes, scale, points, best-fit line, slope triangle, intercepts |
| Analysis | What the graph yields | slope, intercept, derived quantity with uncertainty, comparison with the accepted value |
| Mistake | A known way to go wrong in this experiment | trigger, effect on results, coaching text, severity |
| Attempt | One run by one user in one mode, kept on the device | an append-only list of events; setup, readings, table, graph, analysis and mistakes are rebuilt from it |
| Scenario | A what-if variant of an experiment | changed parameters or assumptions, validated against the model's limits |
| Report | A document rendered from an attempt | sections, format (PDF, DOCX) |

Attempts are **event-sourced**: every action (clamped bob, set length to 0.800 m, started stopwatch) is an event. The same event list drives resume, snapshots, insights and the replay a student sees when comparing a wrong run with a right one. The glossary is kept as `GLOSSARY.md` in the repo, maintained with the domain-modeling skill, and every term above appears in code under the same name.

## Guided mode: the coaching engine

Guided mode is a state machine over eight steps, with a rule engine that watches every event and a coach that steps in only as much as the student needs. It is built around the five reasons the WASSCE guide gives for failing practicals: apparatus handling, tabulation, graph plotting, concept and exposure. Each one is a skill the app tracks and coaches.

**Steps** (ADRs 0057 to 0059). A student can step back at any time:

1. Introduction: the question and why it matters, one thing to try, what is on the bench, and what they will do.
2. Build the set-up from the shelf. Each thing to check ticks as it comes right.
3. Measure: trials, repeats and readings.
4. Tabulate.
5. Plot. The student always plots.
6. Analyse: slope, intercept, the derived quantity.
7. Your notes: the result and how sure of it they can be, what went well, what cost accuracy, the reading worth taking again, and the conclusion in their own words.
8. Report.

An attempt saved with the old ten steps still opens where its student left it.

**Off-track detection.** Each experiment ships a catalogue of known mistakes as rules over events. Examples for the pendulum:

| Skill | Rule fires when | Coach says |
| --- | --- | --- |
| Apparatus | Thread tied round the clamp instead of held in a split cork | The pivot moves, so the length is not what you measured |
| Apparatus | Release angle above 10 degrees | Large swings make the period longer; keep it small |
| Measurement | Counting starts at "one" | You timed 19 oscillations, not 20; start at zero |
| Measurement | Length measured to the top of the bob, not its centre | Measure to the centre of the bob |
| Tabulation | Heading reads `T2` with no unit | Write it as `T²/s²` |
| Tabulation | Mean recorded with fewer places than the readings | Means take one more decimal place than the readings |
| Graph | Scale fills less than half the sheet | Choose a scale that uses at least half of each axis |
| Graph | Slope triangle uses plotted points or is small | Use a large triangle with vertices off the plotted points |
| Analysis | Slope given to 2 significant figures without a unit | Three significant figures, with the unit |

**Help levels.** The student picks one for the whole experiment, or a different one for each skill: Auto, Check my work or On my own (see Data tools). The coach goes from a hint, to Show me, to Fix it for me after two tries. In an exam it is off.

**Allowed mistakes.** Unsafe or impossible actions are blocked, such as a short circuit or a reading beyond an instrument's range. Procedure mistakes are let through, and the simulation carries their effect into the readings, so a student who counts from one really does get g near 10.9 m/s² instead of 9.8, because 19 swings were divided by 20. That honest error is what makes the report worth writing.

**Review, retry and compare.** Your notes and Review list each mistake still in the result with its effect: "counting from one raised g by 11%". The student can redo from any step, keeping earlier work, and Watch both plays the wrong run beside the right one.

**Exam mode** (ADR 0060). Every experiment has an exam, and `/exam` lists them all. The WASSCE hour keeps the guide's time split: 5 min reading, 5 diagram, 5 set-up, 15 performing, 5 tabulation, 10 graph, 10 part (b), 5 calculations and precautions. An exam has six steps: Build, Measure, Tabulate, Plot, Analyse and Part (b). The question stands beside the bench throughout, the coach is off, and nothing on the bench says whether the work is right. The script is marked against a WAEC-style rubric and says what lost most marks. The candidate marks part (b) beside a model answer, and it never counts in the mark. Every sitting is kept on the device.

**Proven, not hoped.** The stage machine is written as a TLA+ model with the pstack statechart skill and checked for three rules: a student can always reach a report, no reading is ever lost, and exam mode never shows a hint.

## Audio mode: the coach you can hear

Mavis Beacon worked because it talked to you while your hands were busy. The audio mode does the same: a narrator walks the student through the practical, notices mistakes and says so, and the lab itself sounds real. Captions are always on, so it works in a silent classroom too.

**What the student hears.**

| Layer | What it does | Offline? |
| --- | --- | --- |
| Spoken coach | Reads each step, explains why, and speaks every correction the coach raises ("you started counting at one; start at zero"). Tone escalates with the coaching level, from a quiet nudge to a full walkthrough | Yes: the browser's own speech engine |
| Count-along | A soft beat while timing oscillations, so the student hears 0, 1, 2… 20 and never loses count | Yes |
| Lab sounds | A sound for every action on a bench, or a decision that it has none (ADR 0063): parts sound of what they are made of; all synthesised in the browser | Yes |
| Simulation sound | The note a sonometer wire plays, a resonance tube swelling, a flask singing; synthesised from the model | Yes |

**Controls.** Sound is off until the student turns it on in the lab's settings, for a silent classroom. Then they choose how much the coach says, its speed and voice, and a volume per layer.

**Accessibility.** For a blind or low-vision student, the narrator also describes the bench ("the bob hangs 80.0 cm below the split cork; the stopwatch reads 0.0 s"), and every action has a keyboard shortcut announced aloud.

**Languages.** Every spoken line comes from the same message files as the text, so a Twi or Ewe translation produces Twi or Ewe audio when those languages arrive.

**Built on.** Web Audio for the sounds and the browser's own speech engine for the voice. A neural voice for the scripted lines, generated at build time, is paused: the test harness is ready (`docs/planning/voice-provider-spike.md`) and needs provider accounts only Mortey can open.

## Simulation, measurement and rendering

Each practical has three layers: a physics model that computes the truth, a measurement layer that turns truth into readings, and a renderer that draws the bench. A simulation uses the model and the renderer, with no measurement layer. Only the renderer differs between a phone and a laptop.

**Physics models (pure TypeScript, SI units, no shortcuts).** Each model goes beyond the textbook formula so that real effects appear when a student causes them.

| Experiment | Model | Real effects it reproduces |
| --- | --- | --- |
| Simple pendulum | Full non-linear equation of motion, integrated with a fixed-step RK4; air damping; bob as a finite sphere | Period grows at large amplitude; length must be measured to the bob's centre; a loose pivot adds length |
| Ohm's law and potentiometer | Circuit solver (nodal analysis) over cells with internal resistance, resistors, rheostat, potentiometer wire, real meters, key | Meter resistance disturbs readings; a cell left switched on runs down; wire heats if current is high |
| Converging lens | Ray tracing (paraxial plus exact), blur from defocus on the screen, parallax for pin methods | Image sharpness shows where the image is; parallax shows when pins coincide |
| Method of mixtures | Lumped heat model: water, calorimeter, stirrer, thermometer lag, Newton cooling to the room | Heat lost to the room, unstirred layers, a thermometer read too early |

**Measurement layer.** Every instrument rounds to its least count, applies its zero error and adds human factors: reaction time on a stopwatch (start and stop), parallax when reading a scale at an angle, needle jitter on meters. Noise comes from a seeded generator, so an attempt replays exactly and a teacher can give a whole class the same apparatus.

**Rendering tiers.**

1. **Realistic Anatomy figures (default, all devices).** Every apparatus is drawn with the Anatomy kit to look like the real object: isometric SVG with four-tone shading, each part in its real material (cast iron, chrome, brass, wood, glass, water; tokens in `packages/ui` materials.css) and the shadows of a thing that has weight, drawn by one helper for every bench (`packages/apparatus/figures/bench.mjs`, ADR 0063). The bench fills the stage at 100%, and the student zooms and pans; a Labels switch adds leader lines and the lettered key, and every part has an exploded pose and a single-part view for its card. Drag-and-snap assembly, keyboard equivalents for every action, and a magnifier for reading verniers, micrometers and meters.
2. **Effects inside the figure.** WebGL layers for water, light and heat glow, following the kit's rules (world space, nothing pops, the SVG still reads without them). In simulations, the hidden physics (a standing wave, the moving air) is drawn over the apparatus as a layer the visitor can switch.
3. **Compact figure modules.** Each figure's build (`packages/apparatus/figures/<id>/build.mjs`) writes its art as compact path data, so detailed apparatus stays inside the offline pack's 4 MB (ADR 0054), and must pass the kit's audit.
4. **Turnable 3D bench (later, opt-in).** Anatomy 3D was chosen over React Three Fiber (ADR 0036): 36 KB against 247 KB, and it still draws without WebGL. It is built in `packages/apparatus` when its screen has a board.
5. **Print sheets.** The Anatomy print pipeline renders the poster, drawing and explainer PDFs from the same figure.

**Time and performance.** Pause wherever something moves in an experiment; play, pause and slow motion in a simulation. Animation stops when off screen or when the tab is hidden, and reduced-motion settings get still frames with stepping.

## Data tools

The table, graph and calculator follow the WASSCE marking rules exactly, because those rules carry about 20 of the 24 marks. Each tool both does the work and checks the student's version of it.

**Results table: generated or your own.** It is a sheet of paper across the stage, and any layout can be changed (ADR 0058).

Every student chooses how their table looks, because real experimenters repeat readings their own way. The checker judges what the table *means*, not whether it matches our layout.

| Option | What the student gets |
| --- | --- |
| Standard table | Generated from the experiment: the right columns, units and repeat layout for WASSCE or the university format |
| Template | Pick a layout (increasing, decreasing, mean; loading, unloading, mean; single reading) and adjust it |
| Draw your own | Start blank: add, rename, reorder or delete columns; set each column's quantity and unit from a picker; add as many repeat columns as you like (t₁, t₂, t₃…) and a mean appears; add derived columns by formula; add a notes column |
| Saved table | Reuse any table you designed before |

- Each column knows its quantity, unit and kind (measured, given, repeat, mean, derived). That's how the checker can mark a student's own design and how the graph can plot any column against any other.
- Readings can be typed, or sent from the instrument with one click ("Record") into the selected cell; the coach can require typing in training mode, because writing the reading is the skill.
- Headings are checked as quantity over unit: `T²/s²`, `log(T/s)`, `l/m`, angles as `i/°`.
- Decimal places are checked against the instrument's least count; means carry one extra place.
- Cells keep exactly what was typed, so 0.80 and 0.8 stay different.

**Help levels: how much the app does for you.** The student picks one, for everything or per skill; an exam is always On my own:

| Level | Calculations and derived columns | Who it suits |
| --- | --- | --- |
| Auto | Filled in automatically, with the working shown line by line | A first-timer who knows no physics |
| Check my work | The student fills them in; each cell is ticked or flagged with the reason | Students practising |
| On my own | Nothing filled, nothing checked until the end | Exam mode, confident students |

**Formulas, symbols and units, everywhere they appear.**

- Every formula is shown typeset with a legend underneath: each symbol, its name, its unit, and where its value comes from ("l: length of the pendulum, m, from your table").
- Hovering or tapping any symbol, on the bench, in the table, on the graph or in the text, opens a card: name, meaning, SI unit, typical size, and a first-principles line on where it comes from.
- Every number on screen carries its unit; a unit picker converts to SI and shows the conversion (80.0 cm = 0.800 m).
- A dimension check warns when a formula's units don't balance.

**Graph sheet** (custom SVG, not a chart library).

- Draws the WAEC 2 mm graph paper at its real proportions (20 cm by 24 cm), filling the stage, either way up.
- The student always plots. On Auto the lab picks the scales, says where each point goes and how far out a wrong one is, and starts the line; "Draw it for me" finishes the graph for a student who is stuck, and the attempt records which parts the lab drew.
- Offers only the scales the guide accepts: 2 cm to 1, 2 or 5 times a power of ten.
- The app checks the best-fit line against least squares and against the guide's rule: through the mean point, with points balanced on both sides.
- Slope triangle: large, with vertices off the plotted points, lettered. Intercepts are read directly, or found by similar triangles when the axes do not start at zero.

**Calculator.** A unit-aware expression engine that tracks significant figures and shows each substitution the way the book does: formula, values with units, result to 3 significant figures. It accepts the student's own answer and checks value, unit and significant figures separately.

**Uncertainty (advanced level).** Absolute and percentage error, propagation through products and powers, error bars, and a least-squares fit with the uncertainty on the slope. This follows the lab manual's error-analysis chapter.

**Import, compare and export.**

- Each experiment offers a blank template (CSV and XLSX) with the right columns and units.
- A student fills it in a real lab, imports it, and sees their points over the model's curve.
- A verdict separates **systematic** error (the whole line shifted: zero error, end correction) from **random** scatter (timing), and says which precaution would have helped.
- Export of readings as CSV, XLSX or JSON, and graphs as PNG, SVG or PDF, in colour or in black and white.

## Reports and insights

Reports and insights work offline from the attempt's own events.

**Lab report.** Generated from the attempt in the WASSCE format: aim, apparatus (with labels as recorded), a set-up diagram (the Anatomy figure in its light theme, lettered with a key, as the guide requires), observations with least counts, the table, the graph sheet, calculations, precautions in the first person, sources of error, and answers to part (b). The student edits every section. PDF and DOCX are generated in the browser, so export works offline.

**Insights (offline, rule-based).** From the mistake catalogue: what was done right, what went wrong, the effect of each mistake on the final result, and a score per skill (apparatus, measurement, tabulation, graph, analysis, precautions). Scores feed the recommended next experiment.

## Snapshots, labelled exports and research use

Anything a student or researcher takes out of the app arrives as a finished, labelled figure that names its source, so it can go straight into a report, a thesis or a slide.

**Snapshots.** A camera button (and the S key) captures the moment: the bench, the table, the graph, or all three. Each stage completion also takes one automatically. Every snapshot stores both an image and the exact state, so it can be reopened in the lab later. Snapshots line up on a timeline in the attempt's notebook. The student can caption, reorder or delete them, then download them one at a time or as a single ZIP with the report.

**How every exported figure is labelled.** It follows the Anatomy kit's figure card:

| Position | Content |
| --- | --- |
| Top left | Figure number ("Fig 3") |
| Top right | A short title ("Simple pendulum: set-up") |
| The drawing | Parts keyed by letter, as the WASSCE guide asks for diagrams; no floating words |
| Under the drawing | The legend (A: retort stand, B: split cork, C: thread, D: bob…) and a one-line caption with the live values (l = 0.800 m, T = 1.79 s) |
| Footer | Physics Anatomy logo and name, the experiment and its version, date and time, and the attempt's seed so the run can be reproduced; an optional display name |

Exports come in PNG (2× resolution), SVG and PDF, in the light print theme by default. Tables and graphs get the same frame.

**Colour graphs.** Every graph can be downloaded in colour as well as in the black-and-white WAEC print style. The colour version uses the experiment's topic hue for the plotted points, the accent red-orange #F0482A for the line of best fit, a distinct colour for the slope triangle and its readings, a different hue for each series when more than one is plotted (for example loading and unloading), and the green #6CC25A graph-paper ruling. It keeps the full labels (title, axes with quantities and units, scales, figure number, legend and the Physics Anatomy mark), and every colour pair is checked for contrast and colour-blind safety, with marker shapes as well as colour telling the series apart. The student picks Colour or Black and white in the export dialog.

**Report formats.** Two templates, both editable: the WASSCE format, and the 15-section university format from the level-200 lab manual (date, title, aim, apparatus, diagram, theory, method, observations, graph, calculation, discussion, precautions, sources of error, conclusion, references).

**For research.**

- **Model card per experiment:** its equations, assumptions, limits and validation results.
- **Versioned experiments**, with a changelog and a suggested citation.
- **Data export** as CSV with a JSON sidecar: seed, model version, instrument specs and conditions.
- **Later:** parameter sweeps that run an experiment across a range, and a Python notebook that reloads the data.

## System architecture

The app is a set of pages and the lab in the browser (ADR 0050). Practicals, simulations, tables, graphs, snapshots and reports run on the visitor's device and save there; nothing about a visitor reaches a server. Pages are served from Cloudflare with a per-request security nonce (ADR 0046), and a service worker keeps the whole site for offline use. The heavy computing happens on each student's own device.

**Repository layout** (one public repository: a Bun workspace with Turborepo for TypeScript, uv for the Python validation):

| Path | Holds |
| --- | --- |
| `apps/web` | The only app, Next.js 16: the site, Experiments, Simulations, Exam and the lab |
| `packages/physics` | Physics models in TypeScript: pure, deterministic, tested; they run in the browser for offline use |
| `packages/instruments` | Measurement layer: least count, zero error, human factors, seeded noise |
| `packages/engine` | Event log, guided state machine, rule engine, coach, scoring |
| `packages/experiments` | Each experiment's definition, mistakes, coach rules, exam marking, print and revision sheets, and tests |
| `packages/apparatus` | The Anatomy kit, every part's figure and its build, materials, the simulations' live layers |
| `packages/analysis` | Units, significant figures, fits, uncertainty, table and graph checks |
| `packages/audio` | Spoken coach lines, count-along and synthesised lab and simulation sounds |
| `packages/ui` | The design system: tokens, materials, components, lab parts, Lucide icons |
| `packages/security` | Security headers and the Content Security Policy |
| `packages/i18n` | Message files for all text and spoken lines, one set per experiment |
| `e2e/` | Playwright: end to end, accessibility and performance |
| `validation/` | Independent Python (NumPy, SciPy) versions of each model that cross-check the TypeScript ones in CI |
| `docs/` | Decision records, guides, the experiment playbook |

**Stack.**

| Concern | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js 16, React 19, TypeScript strict, Bun | Your choice; both earlier projects run on it |
| UI | Tailwind 4, our design system on shadcn and Base UI (Lyra), Lucide icons | Owned, accessible, lab-specific parts |
| Apparatus | The Anatomy kit, vendored and pinned | Realistic isometric figures in real materials, one figure per part |
| Motion | CSS, with small scripts where the physics moves | Short, functional motion with no animation library (ADR 0045) |
| Device storage | IndexedDB via Dexie | Proven in Physics Bench; holds the event log offline |
| Hosting (to set up) | Next on Cloudflare Workers through OpenNext | Pages at the edge; no server of our own |
| Offline | Serwist service worker; installable PWA | Proven in Physics Bench |
| Errors (to choose) | An error tracker, once hosting is set up | Must collect nothing about the visitor; analytics needs its own decision record first |

## Design system, brand and landing page

One token set serves two surfaces: a dark, instrument-like lab and a warm, light marketing site, joined by one red-orange accent and shared type. It is our own design system, built on shadcn's Lyra style (square corners, hairline borders, monospace numbers) over Base UI, with Lucide icons for the interface and Anatomy figures for apparatus.

**Design rules agreed in the mockup round (6 November 2026).** These apply to every screen, component and export, not only the mockups where they were first decided:

- **Square corners everywhere (Lyra).** Buttons, inputs, cards, chips, menus, dialogs, toasts and tooltips have zero radius. Only things that are round in reality stay round: status dots, the bob, progress rings, the stopwatch.
- **Logo: the pendulum P.** A P whose bowl holds a swinging pendulum. The bob is the only red-orange part. It appears in the site header and footer, the lab rail, on every exported figure and on printed sheets.
- **No dummy content.** Every number on the public site is computed from the physics or is a stated fact. No fake counters, version numbers, testimonials, partner links, real school names or experiments that aren't planned.
- **Live physics instead of decoration.** Moving visuals run the real equations: the double-slit hero, the lab's own pendulum bench to pull and time, the live sonometer, and the apparatus taken apart with a name on every part.
- **Labels in sentence case.** No all-caps labels or monospace eyebrow text; monospace is kept for numbers, units and codes.
- **Graphs download in colour or black and white.** See Colour graphs above.
- **Public site layout.** A sticky header that becomes a floating bar on scroll, a centred hero with an outlined second line, a page of cards for the experiments and one for the simulations with their real Anatomy figures, and a footer that lists every place on the site.
- **Say "experiment", never "practical", in anything a visitor reads,** and never say on the homepage how many there are.
- **Real apparatus, real look.** Every apparatus, instrument and material in every practical and simulation is drawn with the Anatomy kit to look like the real object in a school lab, in its real material, with the shadow of its weight: a retort stand with its base, rod, boss head and clamp; a potentiometer wire on its board with brass strips and a metre scale; a dry cell, plug key, rheostat, and meters with real scales. A Labels switch names every part with a leader line and the lettered key. Every part opens a card with its real look, an exploded view, what it does, how to handle it, its least count and its diagram symbol. No practical ships with flat boxes or letters standing in for apparatus.

**Tokens.** The values in use are in `packages/ui/src/tokens.css` and `themes.css`; these are the ones they started from.

| Token | Lab (dark) | Bench paper (light lab) | Site (light) |
| --- | --- | --- | --- |
| Background | #0D0D0D | #F4EFE6 (warm paper, as in your Backcountry and ESP32 references) | #FBFBF6 |
| Surface | #161616 | #FBF8F2 | #FFFFFF |
| Raised and border | #1E1D1D | #E6DFD2 | #ECEBE4 |
| Text | #F0F0F0 | #1F1D1A | #141414 |
| Muted text | #808080 | #6E685E | #6B6B66 |
| Signature accent | #F0482A | #E2401F | #F0482A (darkened for text where contrast needs it) |
| Good, warning, critical | green, amber, red, each with an icon or word too | same | same |

**A colour for each topic.** Inspired by the spectrum of cards in your hero video, each area of physics owns one hue. It appears on topic chips, experiment cards, the landing page, illustrations and the glow on that topic's apparatus, never on body text. Each is checked for contrast and colour-blind safety:

| Topic | Hue |
| --- | --- |
| Mechanics | Amber #F5A524 |
| Heat | Ember orange #FF7A3D |
| Light and optics | Violet #8B7CF6 |
| Waves and sound | Teal #2EC4B6 |
| Electricity and magnetism | Electric blue #3B82F6 |
| Measurement and instruments | Graph-paper green #6CC25A |
| Modern physics (later) | Magenta #E64980 |

The graph sheet keeps the classic green ruling on paper, so it looks like the WAEC sheet students know.

**The lab room** (ADR 0055). Every experiment shares one frame, so the answer to "what do I do now?" is always in the same place:

- **The bench fills the stage,** whole, at 100%. Only the student zooms.
- **One bar above it:** the experiment's name, its steps, Exam mode, the camera, and a button that puts the guide away.
- **The guide beside it:** the current step, its one next action, and what the student works with (the stopwatch, the lengths, the readings, the coach's note on a wrong move).
- **A settings window** behind a cog: help level, help per skill, sound, uncertainties, labels and the share link.
- **An experiment shelf** in place of a menu: every experiment with its picture, search, topics, and how far the student is.
- **A loader of its own** for each experiment and simulation: its own apparatus doing its job (ADR 0056).

The lab also gets a **projector theme**: light and high contrast, because the proposal targets shared projectors in bright classrooms, where dark screens wash out.

**Type.** Geist for the interface, Geist Mono with tabular figures for every number, unit and code, and Bricolage Grotesque for display headlines. All are open-licensed (ADR 0034).

**Rules.**

- Colour carries meaning only in data and status, and never on its own: every status also has a shape or a word.
- Motion in the lab is functional and short (150 to 250 ms). Storytelling motion belongs to the landing page.
- Apparatus figures follow the Anatomy kit's tones, with one lit part per figure: the one the student should watch.
- WCAG 2.2 AA throughout: keyboard access for every lab action, touch targets of at least 44 px, readable labels, a text description of the bench's state for screen readers, and reduced-motion support.

**Homepage** (ADR 0062). Today's design is kept and made stronger, never replaced:

1. **Hero:** the title and two buttons over a double slit, placed by the physics, that glides from one pattern to the next.
2. **Time it yourself:** the lab's own pendulum bench. The visitor pulls the bob and times it, the page works out g from their swing, and counting from one makes it 11% wrong, with the coach saying why.
3. **The anatomy of an experiment:** the pendulum's stand taken apart, each part named the way the lab names it.
4. **The coach in action:** a stageshow demo of the coach catching a mistake.
5. **Exam mode:** a desk whose clock runs the hour while the script fills in.
6. **The features grid:** results, offline, voice, What if, Fix the experiment, snapshots and revision sheets.
7. **Simulations:** a live sonometer to play.
8. **The footer:** every place on the site, in groups.

Every experiment also gets its own server-rendered page with structured data (`LearningResource`) and a social image, so search engines can find it.

## Security, privacy and minors

The safest data is data we never collect, so nobody has an account and nothing about a visitor leaves their device (ADR 0050). With no server of our own, security is about the pages we serve and the code we ship.

**Application controls.**

| Area | Control |
| --- | --- |
| Transport and headers | HTTPS only with HSTS; a strict Content Security Policy with a per-request nonce (ADR 0046); `frame-ancestors 'none'`; a tight Permissions-Policy |
| Abuse | Cloudflare WAF and rate limits in front of the site |
| Input | Zod at every boundary; imports parsed in the browser with size limits |
| Secrets | None in the repository (it is public, ADR 0037); gitleaks in CI; least-privilege deploy tokens |
| Supply chain | Lockfile committed; Renovate for updates; osv-scanner in CI; GitHub Actions pinned by commit SHA |

**Privacy and minors.**

- **No accounts, no personal data.** No sign-in, email, name or date of birth is asked for or kept; children can use every page safely.
- **Work stays on the device.** Attempts live in the browser's own storage and leave it only as the student's exported report.
- **No analytics or AI.** Adding either, or accounts and classes, needs a new decision record first, then a review of the Terms and Privacy pages.
- **Research data** for a UEW study would be a separate, opt-in record, with ethics approval, school permission, parental consent and learner assent, as the proposal states.
- **Law:** the Terms and Privacy pages follow Ghana's Data Protection Act, 2012 (Act 843), and GDPR principles for users abroad. UEW's legal and ethics offices review them before launch.

## Scale, performance and observability

The benchmark device is a low-cost Android phone (2 GB of RAM, a budget processor) on a slow 4G connection, as used in Ghanaian schools. If the app is fast there, it is fast everywhere. Budgets are enforced in CI, so a change that breaks one fails its pull request.

**Performance budgets.**

| Measure | Budget |
| --- | --- |
| JavaScript to open the lab shell | 200 KB compressed or less |
| Extra JavaScript per experiment or simulation | 200 KB compressed or less (ADR 0053) |
| Largest Contentful Paint, landing page, slow 4G | 2.5 s or less |
| Interaction to Next Paint | 200 ms or less |
| Simulation frame rate | 60 fps on mid-range, 30 fps or more on the benchmark phone |
| Memory in a running experiment | 150 MB or less |
| Offline pack for the whole site | 4 MB compressed or less (ADR 0054) |

**Scale.** The site is small pages served from Cloudflare's network, and every simulation and practical runs on the visitor's own device, so there is no server to scale.

**Observability.** None of this exists yet; it arrives with hosting.

- **Errors:** an error tracker for the browser, tagged by release; Workers Logs for request traces.
- **Usage:** none until a privacy-safe analytics service is chosen in its own decision record.
- **Feedback:** a link to report a problem by email or on GitHub; nothing about the attempt is sent unless the visitor attaches their exported report.
- **Alerts:** error spikes and the site being down.

## Software factory

Every change, from a typo to a new experiment, travels the same road: a short-lived branch, a pull request with proof, automated gates, a human review, and a merge that deploys itself. Nothing reaches students that a machine has not checked and a person has not approved.

**Branches and environments.**

- `main` is protected and always deployable. Once hosting is set up, each merge deploys to **staging**, **production** deploys from a version tag after a manual approval and rolls back by redeploying the previous tag, and every pull request gets its own preview URL.
- Work happens on short-lived branches: `feat/…`, `fix/…`, `exp/<experiment-id>`, `docs/…`, `chore/…`.
- Commits follow Conventional Commits; pull requests are squash-merged and lead with the problem, the change, the proof and the risk (tstack's file-pr format).
- CODEOWNERS: anything under `packages/physics` or `packages/experiments` needs a physics reviewer's approval (Dr Acquah until more reviewers join).

**Gates on every pull request.** All run in CI except the figures gate, which is still run by hand (`node build.mjs --audit`).

| Gate | Fails when |
| --- | --- |
| Types and lint | Any type error or lint error |
| Unit and property tests | A test fails; physics functions are fuzzed with fast-check |
| Physics validation | A model disagrees with its analytic result or textbook value beyond tolerance |
| End to end | A Playwright journey fails on desktop or phone size |
| Accessibility | axe finds a serious issue |
| Performance | A performance budget is exceeded |
| Figures | The Anatomy audit or line check fails for a changed figure |
| Security | gitleaks finds a secret, or osv-scanner finds a known vulnerability |
| Translation | A string is missing from the message files |

**Definition of done.** A feature is done when it has: tests; proof from the verification skill driving the real app (screenshots attached to the pull request); keyboard and screen-reader checks; message keys; updated docs and glossary; and a decision record if it made a lasting choice.

**Adding an experiment (the playbook).**

1. Brief: curriculum mapping, aim, level, sources.
2. Physics model with validation tests against the textbooks.
3. Instruments and the mistake catalogue, each mistake with its effect and coaching text.
4. Apparatus figures with the Anatomy kit, plus the three print sheets.
5. Guided flow and written content.
6. Table and graph spec, exam question and rubric.
7. Scientific review and sign-off by a physics reviewer.
8. Usability test with a few students at the target level.
9. An automated beginner run from Introduction to Report on Auto, as a CI gate.
10. Release to everyone; a pilot class tries it and its teacher reports back.

**Docs** live in `docs/`, organised as tutorials, how-to guides, reference and explanation (the technical-writing skill's standard). They include the contributor guide, the experiment authoring guide, architecture, decision records (`docs/adr/`) and, before launch, runbooks for incidents and rollback.

**People joining later.**

- **Lecturers and professors:** join as physics reviewers or content authors through an onboarding guide. Their CODEOWNERS entries and credits are added in one pull request.
- **Contributors:** listed in `CONTRIBUTORS.yml`, which generates the credits page.
- **Sponsors, donors and partners:** follow `docs/partners.md`. It covers tiers, how logos are added (a data file and a review), the donation route (agreed with UEW), and two firm rules: no ads shown to students, and no sponsor influence over content.

**Agents in the factory.** Agents build and open the pull requests, following `AGENTS.md`. A human always presses merge.

## Scientific validation and content

The app's promise is that a careful student gets the accepted value and a careless student gets a believably wrong one. Each experiment proves both, in code, at four levels before it ships.

| Level | What is checked | Pendulum example |
| --- | --- | --- |
| 1. Model vs analysis | The model matches exact solutions where they exist | At small angles the period matches 2π√(l/g) within 0.1%; at 30° it matches the elliptic-integral result |
| 2. Model vs references | Constants and outcomes match the textbooks and data tables | g for Accra, about 9.78 m/s²; heat capacities and resistivities from Cutnell & Johnson and Giancoli |
| 3. Scripted students | A "careful student" script recovers the accepted value within its stated uncertainty; a "careless student" script shows each catalogued error | Counting from one raises g by about 11% |
| 4. Physical comparison | Simulated results are compared with real measurements taken in a UEW lab, as the proposal requires | A reference data set kept with the experiment |

Levels 1 and 2 run twice: once against the TypeScript model the app uses, and once against an independent Python version written with NumPy and SciPy (for example SciPy's elliptic integrals for the large-angle pendulum). Two implementations that agree are far more convincing than one that passes its own tests.

**Corrections log.** Every error found in the source book is recorded in `docs/content/corrections.md`, with the corrected working, so teachers can see what changed and why. The first two entries are already known:

- **Helical spring:** the book prints 12.5 N/m. The correct value is 0.490 ÷ 0.039 = 12.6 N/m to 3 significant figures.
- **"Total stretch of 20 cm":** the book solves this as the spring's final length. The wording should say "total length".

**Content pipeline.**

- Each experiment's text is in its own message files in `packages/i18n`, so it can be translated.
- Every number in the prose comes from the model through a typed units helper, so text and simulation can never disagree.
- Nothing is copied from the WASSCE book or the lab manual: procedures are written fresh, and syllabus topics are referenced by name.
- Each experiment has an SHS core and an advanced layer for university users (uncertainty, model limits).
- Primary and JHS variants follow the proposal's 12 after v1.

**Reviews.**

- A physics reviewer signs off on the model, the numbers and the mistake catalogue.
- A practising teacher signs off on the wording, the steps and the timing.
- Both sign-offs are recorded on the pull request.

## How a practical is built

Every practical is built to the simple pendulum's standard, one pull request at a time, and is done when someone who knows no physics finishes it on the Auto help level.

1. **Physics model.** The equations live in `packages/physics`, tested against the analytic result and the independent Python model in `validation/`; a physics reviewer approves them. Every number a student sees comes from here.
2. **Experiment definition.** `packages/experiments` holds the parts, the slots they go in, the readings, the mistakes the coach watches for, the safe failures and the WASSCE marking.
3. **Apparatus figure.** Drawn with the Anatomy kit in `packages/apparatus/figures/<id>/build.mjs`, which writes the figure's art module; `node build.mjs --audit` must pass. Every part has a real material (`packages/ui` materials.css), a soft contact shadow, an exploded pose and a single-part view for its card. The worktop and shadows come from `figures/bench.mjs`, and `scripts/loaders.ts` makes its loader.
4. **The lab, in the shared lab room.** Eight steps: Introduction, Build, Measure, Tabulate, Plot, Analyse, Your notes, Report. The room brings the spoken coach, captions, help levels, snapshots, pause, uncertainties, What if, Fix the experiment, Review and exam mode to every experiment. The practical lists a short tour for each step, in its own words (\`step-tours.ts\`), offered the first time a student reaches the step and kept in Help.
5. **Meet the apparatus and the shelf.** Part cards (real look, taken apart, purpose, handling, least count, diagram symbol) and an apparatus shelf that also holds things the practical does not need.
6. **The bench.** Real colour, zoom and pan, precise controls, a sound (or none, on purpose) for every action, and skill drills before first use.
7. **What each experiment gives of its own:** its Introduction, its notes, its exam paper (question, marking scheme and part (b)), its revision sheet, and its Fix the experiment and What if questions. Tests go through the catalogue and fail for an experiment without its Introduction, notes, exam, loader or sounds.
8. **Proof.** End-to-end tests including an automated beginner run from Introduction to Report on Auto, accessibility checks, and the budgets (the shell at most 200 KB of JavaScript, the lab at most 200 KB more, the whole site's offline pack at most 4 MB); screenshots from the browser in the pull request.

A new screen needs its board approved first. Each pull request says problem, change, proof and risk; Mortey approves it in chat and it is squash-merged.

## How a simulation is built

Simulations follow the same rules as practicals but have no steps, marks, coach or report (ADRs 0049 and 0061). The vibrating string is the reference.

1. **Physics model** in `packages/physics`, with its Python twin and a reviewer, as for a practical.
2. **Figure.** The Anatomy kit's build (`packages/apparatus/figures/<id>/build.mjs --module`) writes the still art; a React live layer moves its parts and draws the hidden physics (the standing wave, the moving air) as switchable layers. Parts carry real materials.
3. **The shared simulation screen.** The apparatus fills a stage with the graph always under it and one panel beside it: a question, the one number to watch and something to find. It has tools to pick up, sliders with typed values, play, pause and slow motion, sound, a snapshot, a share link, a tour in its own words, Where the model breaks, and a shelf of every simulation. A simulation gives one definition, and opens away from every answer.
4. **Catalogue and pictures.** The simulation joins the catalogue, the Simulations page and the topic menus; its card picture is captured in real colour with `node packages/apparatus/scripts/card-svg.mjs --only=<id>`.
5. **Proof.** An end-to-end spec for its settings, keyboard, offline use and phone layout, and the accessibility check.

## Roadmap

The phases run in order, each building on the one before. Phases 3 and 4 (accounts, classrooms and AI) were dropped when the project became the web practicals and simulations only (ADR 0050), so the numbers skip from 2 to 5. Phases 7 to 10 were added before going live and are built; Phase 6, hardening and the pilot, now comes last.

### Phase 0: Foundations

- [x] Mockups on a Claude Design canvas for your approval: landing page, lab screen (desktop and phone), table builder, graph sheet, report
- [x] Logo: three directions drawn for you to choose
- [x] Create `physics-anatomy` on your Desktop: Bun workspace, Turborepo, uv for the Python validation, `.gitattributes`, `.gitignore` (scans excluded), branches
- [x] Harvest review of Wavelab and Physics Bench: each module marked keep, rewrite or drop, with a reason
- [x] Install the selected skills and the pstack plugin; generate the verification skill
- [ ] CI with every gate from the software factory section, for TypeScript and Python
- [ ] Hosting spike: Next 16 on Workers via OpenNext; the service worker
- [x] Design system package: tokens, topic colours, Lyra components, Lucide icons, type prototype, projector theme, component catalogue
- [x] Docs skeleton, `GLOSSARY.md`, decision records from the decision log
- [ ] Connect the GitHub repository (public, ADR 0037) and a Cloudflare account (needs you)

* [x] Local setup on Windows, documented in `docs/how-to/local-setup-windows.md`
* [ ] Services inventory and deployment docs
* [ ] Trademark check on the name; licences inventory
* [x] Running-cost estimate for the static site at 1,000, 10,000 and 100,000 students

### Phase 1: Core engine and the pendulum

- [x] Physics, instruments and analysis packages with validation tests and the Python cross-check
- [x] Event store on the device; attempts and exact resume
- [x] Guided state machine (checked in TLA+), rule engine, help levels
- [x] Lab screen (replaced by the lab room, Phase 10)
- [x] Parts tray, drag-and-snap assembly, magnifier, keyboard actions
- [x] Flexible table builder (standard, template, draw your own), graph sheet, calculator
- [x] Assist levels, formula cards, symbol and unit cards everywhere
- [x] Spoken coach with captions, count-along, synthesised lab sounds
- [ ] Neural voice for the scripted lines (paused; needs provider accounts)
- [x] Snapshots, labelled exports (PNG, SVG, PDF) and the ZIP bundle
- [x] Review, retry and compare
- [x] Report in WASSCE and 15-section formats, as PDF and DOCX; print sheets from the Anatomy pipeline
- [x] Exam mode for the pendulum
- [ ] Offline PWA; run on the benchmark phone
- [x] 3D bench spike: Anatomy 3D against React Three Fiber

### Phase 2: Three more flagships

- [x] Ohm's law and potentiometer: circuit solver, real meters, mistake catalogue
- [x] Converging lens: ray tracing, screen, pin parallax
- [x] Method of mixtures: heat model, thermometer lag, heat loss
- [x] Data templates, import and compare
- [x] Advanced uncertainty layer
- [x] Physical reference data collected in a UEW lab

### Phase 5: Brand and landing page

- [x] Final logo set: SVG, favicon, PWA icons, social card
- [x] Landing page: shader hero, isometric cards, product demos
- [x] Experiment pages with structured data
- [x] Team, partners, contributors and donate pages

### Phase 6: Hardening and pilot

- [x] Security review of the static site: headers, Content Security Policy, dependencies
- [ ] Accessibility audit and translation readiness check
- [ ] All six practicals and three simulations on the benchmark phone
- [ ] Usability tests with students; privacy documents reviewed by UEW
- [ ] A pilot class (the teacher sends the links), then the launch checklist

### Phase 7: Open lab and redesign (before going live)

Decided by Mortey on 26 November 2026, ahead of a local presentation. The lab is open to anyone, like PhET, with no sign-in. The public app got a redesign that improved the existing design: its colours, live demos, Anatomy figures and large footer wordmark stay. The six practicals are the first six; more follow after launch. Brief, board and records: pull request 143.

- [x] Brief, decision records and boards approved (landing, practicals page, lab)
- [x] Shared parts in `packages/ui` for the new boards
- [x] Landing page from its board
- [x] Practicals page and experiment pages from their boards
- [x] Lab shell from its board; unbuilt steps hidden
- [x] Reading pages, 404 and offline

### Phase 8: A real lab for the first six practicals (before going live)

Decided by Mortey on 26 November 2026, after he could not finish any of the six. The bar: someone who knows no physics finishes each practical from Question to Report on the Auto help level, guided all the way, and feels they worked with real apparatus in a real lab. Plan: `docs/planning/lab-overhaul-plan.md`; boards: pull request 155.

Every item is done but the last, which needs real people. The audit, item by item, is `docs/planning/phase-8-audit.md`. The redesign (Phase 10) later replaced the playback speed, the line drawing switch and the step camera.

- [x] Install the anatomy skill for the project, pinned in `skills-lock.json`
- [x] One lab frame for all six practicals: the same settings, spoken coach, captions and Read aloud in each (pull request 154)
- [x] Snapshots, reset, step back and pause in every practical, not only the pendulum
- [x] Boards approved: labelled bench, part card, apparatus shelf, coach on the bench, skill drill, precise controls
- [x] Every apparatus redrawn with the Anatomy kit to look like the real object, with a Labels switch and the lettered key, for all six practicals
- [x] The same Anatomy figures everywhere a practical appears: the practical cards, the landing page's demos (live and interactive, built from the Anatomy kit's models), the reports and the print sheets. One figure per part, drawn once in packages/apparatus
- [x] Part cards and Meet the apparatus: real look, exploded view, purpose, handling, least count and diagram symbol; the diagram and the bench highlight each other
- [x] Pick the apparatus from a shelf that also holds things the practical does not need
- [x] A coach that unsticks: the next part lit, a wrong action marked at once with the reason beside the bench, Show me, and Fix it for me after two tries; no dead ends
- [x] Guided measuring: the coach names the next reading; the table opens from the first reading and fills one row per value
- [x] Precise controls: a typed value, ±0.1 and ±1 buttons, arrow keys, snapping to the least count
- [x] Skill drills before first use: reading a meter, a metre rule without parallax, a thermometer, a stopwatch
- [x] Real-lab feel in all six: lab sounds, needle jitter, a working stopwatch, safe failures the coach explains
- [x] Proof: an automated beginner run per practical, start to Report on Auto, as a CI gate; each procedure checked against the WASSCE guide and lab manual
- [x] First-run tour: the lab notices a visitor's first time in each practical and offers a short, skippable tour of the bench, the coach, the step strip and the settings; it can be replayed from Help at any time
- [x] Responsive on every device: the lab works on a phone
- [x] Real lab colours in all six: every part in its real material (cast iron, chrome, brass, wood, glass and so on, tokens in `packages/ui` materials.css), soft contact shadows; the bench in a view that zooms and pans
- [x] Practise and revise in all six: Fix the experiment, Review and Watch both, What if with Open on the bench, right and wrong marked on the bench, and a revision sheet (pull requests 211 to 213, 221, 227, 228 and 230)
- [ ] Five people who know no physics complete each practical unaided

### Phase 9: Simulations, beside the practicals (before going live)

Decided by Mortey on 26 November 2026. Physics Anatomy has two areas: **Experiments**, where a student performs a marked experiment step by step, and **Simulations**, where anyone explores the physics freely, as in PhET and oPhysics. Simulations start with three on waves and sound, taken from Physics Bench's models and rebuilt here; more follow after launch. Each one is a real-world simulation: real apparatus drawn with the Anatomy kit, real sounds, and the hidden physics made visible on top of it. Decision record 0049.

| Simulation | What you change | What you see and hear |
| --- | --- | --- |
| Vibrating string (sonometer) | Load on the hanger, distance between the bridges, the wire, the harmonic | The wire's standing wave in slow motion, nodes and antinodes, the paper rider thrown at resonance, the note it plays; f, v and λ live |
| Resonance tube | Water level, tuning fork, room temperature | The air column's standing wave drawn over the glass, the sound swelling at each resonance, the end correction; the first and second resonance lengths |
| Helmholtz resonator | Water in the flask, the signal generator's frequency | The plug of air bouncing in the neck on the spring of air in the bulb, the loudness peak at resonance; f against the air volume |

- [x] Boards approved: the Simulations page, a simulation screen, and the landing page's Simulations section
- [ ] Physics models for the three, tested against the analytic results and the independent Python models, with a physics reviewer's approval (built and merged in pull requests 159, 160 and 161 on 27 November 2026; the physics reviewer's approval is still to come)
- [x] Apparatus drawn with the Anatomy kit: sonometer, slotted masses and hanger, paper rider, tuning forks, resonance tube and reservoir, round-bottom flask, signal generator and loudspeaker
- [x] The simulation screen, shared by all simulations: the bench, sliders with typed values, play, pause and slow motion, layers that show the hidden physics, live readouts and graph, sound, a snapshot, and a link to the related experiment; rebuilt in Phase 10
- [x] Where the model breaks, in every simulation (pull request 229)
- [x] The three simulations built on it (the vibrating string, pull requests 169 and 173; the resonance tube, pull request 205; the singing flask, pull request 206)
- [x] The Simulations page, the header's Simulations link, and simulations in the topic menus (Waves and sound)
- [x] The landing page shows the Simulations area with a live sonometer
- [x] First-run tour of the simulation screen, as for the practicals: offered on a visitor's first simulation, skippable, replayable from Help
- [x] Offline, keyboard, screen reader and phone checks; end-to-end tests for each simulation (pull requests 205 and 206)

### Phase 10: The redesign (before going live)

Approved by Mortey on 22 December 2026, after his review of the running app, and finished on 23 December. It holds for every experiment and simulation, present and future. Boards: `design/mockups/redesign/`; record: `docs/planning/redesign-plan.md`; decisions: ADRs 0055 to 0063.

- [x] Quick fixes: tips on every icon, fair exam marks and clock (pull request 236)
- [x] The lab room: one bar, a settings window, an experiment shelf, a bench that fills the screen (237)
- [x] A loader for each experiment and simulation, its own apparatus doing its job (238)
- [x] An Introduction for every experiment, and eight steps (239)
- [x] The student draws the graph and the table, on the whole stage (240)
- [x] Your notes in place of Conclude (241)
- [x] Exam mode: the question beside the bench, part (b), and an exam for every experiment (242)
- [x] One screen for every simulation, with tools and something to find (243)
- [x] The homepage, with today's design made stronger (244)
- [x] Heavier apparatus and the sounds of the bench (245)
- [ ] The physics reviewer's approval of what the redesign changed: the balanced-line and half-the-paper rules (ADRs 0058 and 0059), the two exams they affect, and the words of the Introductions and Your notes

## Also needed: gaps found in the final review

A last pass over the plan, reading it as a student, a school, a lawyer and an on-call engineer, found the things a launch needs that no section owned yet. First-run onboarding is built (Phases 8 and 9); the rest are below.

Specs and status for every item: Gap fixes. The legal documents are drafted in the separate Legal and Policy Pack.

| Item | Why it matters | Lands in |
| --- | --- | --- |
| Experiment versioning for saved work | A fix to an experiment must not break or silently change an attempt saved under the old version; each attempt pins its version, and old versions stay loadable | Done (ADR 0075) |
| Lite mode | Lower-detail figures, no shader, smaller downloads for the weakest phones and data plans | Done (ADR 0076) |
| Print stylesheets | Reports, tables and graphs that print cleanly from the browser in black and white (the PDFs do this now) | Done |
| Search | Find a practical, a simulation, a symbol, a formula or a glossary term from anywhere (Ctrl+K); the shelves search experiments and simulations now | After launch |
| Legal documents | Terms of use, privacy policy, child safeguarding policy, accessibility statement, reviewed by UEW | Phase 6 |
| Name and brand check | A trademark search on "Physics Anatomy" before buying the domain and printing anything | Phase 0 |
| Licences of everything we ship | Fonts, synthesised and recorded sounds, the TTS voice's licence, the Anatomy kit (MIT), every npm and PyPI package; a generated notices page | Done, and checked in every pull request |
| Real-device testing | Emulators miss real phones; test on a shelf of three low-cost Android phones and a school projector, plus a cloud device lab | Phase 6 |
| Support and incident process | Who answers problem reports and how fast; on-call steps for an outage; a status page | Phase 6 |
| Running costs and funding | A monthly cost estimate for the static site (Cloudflare, an error tracker, a neural voice if chosen) matched to the grant budget | Phase 0, reviewed each phase |

## Risks, open questions and next step

The biggest risk is breadth: the vision covers every topic and every level, and trying all of it at once would ship none of it well. The plan's answer is six experiments and three simulations proven end to end before any more.

| Risk | Effect | Mitigation |
| --- | --- | --- |
| Scope grows faster than delivery | Nothing ships | Six practicals and three simulations to the pendulum's standard before more; new ideas go to a backlog with a decision record |
| One main developer | Work stalls if Mortey is unavailable | Docs, decision records and the factory let new people and agents pick up work; recruit reviewers early |
| Next.js on Cloudflare through OpenNext has gaps | Some Next features may not run on Workers | The lab runs in the browser, so little depends on the server runtime; any host that runs Next.js is the fallback |
| Low-cost phones struggle | Students give up | Budgets enforced in CI; SVG by default; the offline pack held to 4 MB |
| Detailed figures outgrow the budgets | Slow downloads, a pack too big to keep offline | Compact figure modules; each new figure reports the pack's size in its pull request (ADR 0054) |
| Physics credibility | Teachers stop trusting it | Four validation levels; reviewer sign-off; public corrections log |
| Beta libraries | Breaking changes | None in use; any new one is wrapped behind our own components, pinned, and tried in a spike first |
| Copyright in source materials | Legal exposure | All content written fresh; scans stay private |
| Student data protection | Legal and trust damage | No accounts and no personal data collected (ADR 0050); legal review before launch |
| Windows and Linux mixed development | Broken line endings or binaries | `.gitattributes`; dependencies installed on Windows |

**Open questions.**

- [ ] Domain name.
- [ ] Donation route, agreed with UEW.
- [ ] Pilot schools and dates, aligned with the proposal's months 1 to 4.
- [ ] A physics reviewer for the three simulation models and the redesign's changes.

**Next step.** Get the physics reviewer's approval of the simulation models and the redesign's changes, and run the unaided test with five people per experiment (`docs/how-to/run-the-unaided-test.md`). Set up the Cloudflare account and hosting. Then start Phase 6: the security review, the accessibility audit, the benchmark phone and the pilot class.
