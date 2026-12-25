# Design: the approved mockups

The screens in `mockups/` were designed and approved on the Phase 0 design canvas
(claude.ai/artifact/NUVrA7XN8LsNdYNFzJ19iJ). **They are the specification.** Each screen in the
apps is rebuilt from its mockup: same layout, copy, colours, spacing, states and interactions.

| Board                              | File                          | Screenshot             | Builds into                                                  |
| ---------------------------------- | ----------------------------- | ---------------------- | ------------------------------------------------------------ |
| Landing page                       | `Main.dc.html`                | `screens/Main.jpg`     | `apps/web` `/`                                               |
| Lab, desktop                       | `Lab.dc.html`                 | `screens/Lab.jpg`      | `apps/web` lab                                               |
| Lab, phone                         | `LabPhone.dc.html`            | `screens/LabPhone.jpg` | `apps/web` lab at phone width                                |
| Table builder and graph sheet      | `redesign/lab.html`           | its steps 4 and 5      | `apps/web` steps 4 and 5, ADR 0058                           |
| Report and labelled export         | `Report.dc.html`              | `screens/Report.jpg`   | `apps/web` step 8                                            |
| Snapshot notebook                  | `Notebook.dc.html`            | `screens/Notebook.jpg` | `apps/web` notebook                                          |
| Review, retry and compare          | `Review.dc.html`              | on the canvas only     | `apps/web` review                                            |
| Exam mode                          | `redesign/exam.html`          | the whole board        | `apps/web` exam, ADR 0060                                    |
| Ohm's law: wiring, measuring       | `Ohms.dc.html`                | on the canvas only     | `apps/web` `/lab/ohms-law`                                   |
| Converging lens: the image         | `Lens.dc.html`                | on the canvas only     | `apps/web` lens lab                                          |
| Converging lens: two pins          | `Pins.dc.html`                | on the canvas only     | `apps/web` lens lab, pins                                    |
| Method of mixtures                 | `Mixtures.dc.html`            | on the canvas only     | `apps/web` mixtures lab                                      |
| Mixtures, a hot solid              | `MixturesSolid.dc.html`       | on the canvas only     | `apps/web` hot-solid lab                                     |
| Model check, your lab data         | `ModelCheck.dc.html`          | on the canvas only     | `apps/web` `/lab/<id>/check`                                 |
| Uncertainties, advanced layer      | `Uncertainty.dc.html`         | on the canvas only     | `apps/web` steps 6 to 8                                      |
| First-run tour                     | `Tour.dc.html`                | `screens/Tour.jpg`     | `apps/web` onboarding                                        |
| AI help                            | `AI.dc.html`                  | approved 2026-11-19    | `apps/web` lab: the help menu and What if (no AI, ADR 0050)  |
| Logo                               | `Logo.dc.html`                | `screens/Logo.jpg`     | `packages/ui` logo component                                 |
| Logo set                           | `LogoSet.dc.html`             | approved 2026-11-19    | `packages/ui/brand`, app icons                               |
| Experiment page                    | `ExperimentPage.dc.html`      | approved 2026-11-25    | `apps/web` `/experiments/<id>`                               |
| Team, partners, contribute, donate | `People.dc.html`              | draft for approval     | `apps/web` `/about`, `/partners`, `/contribute`, `/donate`   |
| Landing page, revised              | `Landing.dc.html`             | approved 2026-11-26    | `apps/web` `/`                                               |
| Practicals page                    | `Practicals.dc.html`          | approved 2026-11-26    | `apps/web` `/experiments`                                    |
| Lab, revised                       | `LabOpen.dc.html`             | draft for approval     | `apps/web` lab                                               |
| Simulations page                   | `Simulations.dc.html`         | approved 2026-11-27    | `apps/web` `/simulations`                                    |
| Simulation screen                  | `Simulation.dc.html`          | replaced (ADR 0061)    | see `redesign/sims.html`                                     |
| Landing page, simulations          | `LandingSimulations.dc.html`  | approved 2026-11-27    | `apps/web` `/`, header, footer, topic menus                  |
| Lab overhaul: bench with labels    | `LabLabels.dc.html`           | approved (PR 155)      | `packages/apparatus`, lab "Labels" switch                    |
| Lab overhaul: part card            | `PartCard.dc.html`            | approved (PR 155)      | lab part cards, "Meet the apparatus"                         |
| Lab overhaul: apparatus shelf      | `ApparatusShelf.dc.html`      | approved (PR 155)      | lab Build step, picking apparatus                            |
| Lab overhaul: coach on the bench   | `LabCoach.dc.html`            | approved (PR 155)      | lab coach (wiring, Show me, Fix it for me)                   |
| Lab overhaul: skill drills         | `SkillDrill.dc.html`          | approved (PR 155)      | lab, before an instrument is first used                      |
| Lab overhaul: precise control      | `PreciseControl.dc.html`      | approved (PR 155)      | lab position controls                                        |
| Fix the experiment                 | `FixExperiment.dc.html`       | approved 2026-12-17    | every practical: Fix the experiment, Review, What if         |
| Live tiles and What changed        | `LiveTiles.dc.html`           | approved 2026-12-17    | every practical: reading tiles, What changed in the coach    |
| The view follows the step          | `StepCamera.dc.html`          | replaced (ADR 0055)    | every practical: framed bench per step, Replay, keys         |
| Lesson details and the loader      | `LessonDetails.dc.html`       | approved 2026-12-18    | every practical and `/experiments/<id>`; `LogoLoader`        |
| Right and wrong, Tricky steps      | `GoodBadLabels.dc.html`       | approved 2026-12-18    | every practical: labels at Measure, Tricky, step times       |
| Revision sheet                     | `RevisionSheet.dc.html`       | approved 2026-12-18    | every practical: a fourth print sheet, PDF and offline pack  |
| Where the model breaks             | `ModelBreaks.dc.html`         | approved 2026-12-21    | every simulation: formula against full model, two lists      |
| **The redesign**: the lab          | `redesign/lab.html`           | approved 2026-12-22    | every experiment (ADR 0055)                                  |
| The redesign: simulations          | `redesign/sims.html`          | approved 2026-12-22    | every simulation (ADR 0061)                                  |
| The redesign: exam mode            | `redesign/exam.html`          | approved 2026-12-22    | `/lab/<id>/exam` and the page that lists every exam          |
| The redesign: homepage             | `redesign/home.html`          | approved 2026-12-22    | `apps/web` `/` and every public footer (ADR 0062)            |
| Simulations page, by topic         | `redesign/simulations.html`   | approved 2026-12-23    | `apps/web` `/simulations`, in place of `Simulations.dc.html` |
| Experiments page, by topic         | `redesign/experiments.html`   | approved 2026-12-23    | `apps/web` `/experiments`, in place of `Practicals.dc.html`  |
| Circuit bench                      | `redesign/circuit-bench.html` | approved 2026-12-25    | `apps/web` `/simulations/circuit-bench`                      |

The circuit bench board (`redesign/circuit-bench.html`) is a working page: put parts on the board, right or
wrong, and `packages/physics` solves what you built. Its parts are drawn by
`packages/apparatus/figures/circuit-bench/build.mjs`, and its desktop and phone screenshots are in
`screens/circuit-bench/`. It is the shared simulation screen with one thing added, the box of parts, and on
a phone the bench stands above the diagram, not beside it.

The team page (`/about`) goes beyond its `People.dc.html` draft: larger round portraits on one background
(a placeholder until a photo is ready), a few sentences where a person wants them, and how the lab is
built. Its screenshots, for approval, are in `screens/about/`.

The redesign boards are working pages: open them in a browser. Where they differ from an older board,
they win (ADR 0055, 0057, 0061 and 0062); what is built and what is next is in `docs/planning/redesign-plan.md`.

The two pages by topic have desktop and phone screenshots in `screens/by-topic/`. Their words are the
site's own, and their pictures are the site's own figures.

The lab overhaul boards have desktop and phone screenshots in `screens/lab-overhaul/`. Their
apparatus is drawn with the Anatomy kit, and their example readings come from the Ohm's law
model (`packages/physics` terminal-pd).

The right and wrong board has desktop and phone screenshots in `screens/good-bad-labels/`. Its
numbers were worked out with `packages/physics` (pendulum, terminal-pd, lens, calorimetry).

The Fix the experiment board has desktop and phone screenshots in `screens/fix-experiment/`. Its
benches are the lab's own Anatomy figures (`PendulumBench`, `LensFigure`), and its numbers come
from `packages/physics` (pendulum and lens).

The live tiles board has desktop and phone screenshots in `screens/live-tiles/`, with the lab's own
benches; its readings come from `packages/physics` (pendulum and terminal p.d.).

The step camera board (the view follows the step) has screenshots in `screens/step-camera/`,
with the lab's own benches; its frames are boxes round the parts that `packages/apparatus` names.

The revision sheet board has desktop and phone screenshots in `screens/revision-sheet/`, with the
lab's own benches and graphs; its numbers come from `packages/physics` (pendulum and terminal p.d.),
and its "If you see this" rows replay each Fix the experiment mistake.

The Where the model breaks board has desktop and phone screenshots in `screens/model-breaks/`,
with the simulations' own live Anatomy figures; its numbers come from `packages/physics`
(sonometer, resonance tube and Helmholtz, with the new models the build adds).

The `.dc.html` files are the source: open them on the canvas to see every state and interaction.
The screenshots were taken without web fonts, so type looks slightly different; the canvas is
the reference for type.

## How a screen is accepted

1. Build it with components and tokens from `packages/ui` (no one-off colours or radii).
2. Take a screenshot at the same size as the mockup and attach both to the pull request.
3. Any difference from the mockup is either fixed or listed in the pull request and approved
   by Mortey before merge.
4. Live parts (the double-slit hero, the draggable pendulum, the isometric experiment cards,
   the exploded apparatus) run on `packages/physics`, never on typed-in numbers.

## Rules that apply to every screen

These were agreed in the mockup round and override any mockup that missed them:

- **Square corners (Lyra).** Zero radius on buttons, inputs, cards, chips, menus, dialogs,
  toasts and tooltips. Only things that are round in reality stay round: status dots, the bob,
  progress rings, the stopwatch.
- **The pendulum P logo.** The bob is the only red-orange (#F0482A) part.
- **No dummy content (D29).** Every number is computed from the physics or is a stated fact.
  Dashboards show example data only behind a visible "Example data" label.
- **Sentence case.** No all-caps labels or monospace eyebrow text. Monospace is for numbers,
  units and codes.
- **One dashboard pattern** for any dashboard: headline tiles with a "View…" link, hatched bar
  charts, a needs-attention list with chips, a detail drawer with one main action, an undo
  toast, search on / and ⌘K, collapsible navigation groups.
- **Graphs download in colour or black and white (D31).**
- **Accessibility floor:** keyboard focus visible, reduced motion respected, contrast checked,
  every interactive part labelled.
