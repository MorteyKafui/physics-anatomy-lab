# Physics Anatomy

**Physics from first principles.** A virtual physics lab for SHS (WASSCE) to university students,
teachers, lecturers and researchers, built at the University of Education, Winneba. It is free, needs
no account and works offline.

It has two parts:

- **Experiments.** Build the apparatus from its parts, take readings with realistic instruments, and get
  coached step by step until the table, graph and report are right.
- **Simulations.** Change anything and see what happens, with real apparatus, sound, a graph that follows,
  puzzles to work out, and the place where the simple formula stops working.

The lab runs in the browser. There is no backend, and nothing about a visitor leaves the device
([ADR 0050](docs/adr/0050-web-practicals-and-simulations-only.md)).

## What is in it

**Experiments:** the simple pendulum, Ohm's law and the potentiometer, the converging lens (with a screen,
and with two pins) and the method of mixtures (with water, and with a hot solid).

Each one goes from an Introduction to a Report in eight steps, and has:

- a coach with three help levels, spoken aloud if you like, and an exam mode without it
- a table and graph you draw yourself, checked against the WASSCE marking rules
- Your notes, Review, Fix the experiment, What if and a revision sheet
- a report as PDF or DOCX, labelled snapshots, and print sheets

**Simulations,** by topic:

| Topic                     | Simulations                                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Electricity and magnetism | A.C. circuit, capacitor, circuit bench, electric field, force on a wire, lamps in series and parallel, magnet and coil                                 |
| Heat                      | Gas in a syringe, ice to steam                                                                                                                         |
| Light                     | Glass block and prism, laser and slits, lenses                                                                                                         |
| Mechanics                 | Balancing a metre rule, collisions on an air track, floating and sinking, mass on a spring, planets and orbits, projectile launcher, trolley on a ramp |
| Modern physics            | Electron beam, light from hydrogen, photoelectric effect, radioactive decay                                                                            |
| Waves and sound           | Doppler effect, resonance tube, ripple tank, singing flask, vibrating string                                                                           |

## Where it stands

The experiments and simulations are built. The site is not live yet: hosting, the physics reviewer's
approval, tests with students and a pilot class come first. The
[master plan](docs/planning/master-plan.md) lists what is left, and the
[simulations roadmap](docs/planning/simulations-roadmap.md) how the simulations were chosen.

## Getting started on Windows

You need Git, Bun and uv (for the Python physics models). From the repository root, in PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-windows.ps1   # install and check everything
bun run dev                                                         # http://localhost:3000
```

The full guide is [`docs/how-to/local-setup-windows.md`](docs/how-to/local-setup-windows.md).

## Checking your work

```powershell
bun run check                                            # types, lint and tests
bun run format:check                                     # formatting
bun run build; bun run e2e                               # browser, accessibility and performance tests
cd validation; uv sync; uv run pytest                    # the independent Python physics models
```

CI runs all of these on every pull request, with a secret scan, a scan for known vulnerabilities and a
TLA+ check of the lab's steps.

## Layout

| Path                   | Holds                                                                           |
| ---------------------- | ------------------------------------------------------------------------------- |
| `apps/web`             | The site, the experiments and the simulations (Next.js 16, React 19)            |
| `packages/physics`     | The physics models: pure, deterministic, tested. Every number shown starts here |
| `packages/instruments` | Least count, zero error, human factors, seeded noise                            |
| `packages/engine`      | Saved attempts, the eight steps, the coach, tables, graphs, snapshots and exams |
| `packages/experiments` | Each experiment: its definition, mistakes, marking, exam and sheets             |
| `packages/apparatus`   | The Anatomy kit and every apparatus figure                                      |
| `packages/analysis`    | Units, significant figures, fits, table and graph checks                        |
| `packages/audio`       | The spoken coach and the sounds of the bench                                    |
| `packages/i18n`        | Every word on screen or spoken (British English)                                |
| `packages/ui`          | The design system: tokens, themes, components, loaders and the logo             |
| `packages/security`    | The site's security headers and Content Security Policy                         |
| `validation`           | Independent Python models that the TypeScript ones must agree with              |
| `e2e`                  | Playwright: journeys, accessibility and performance budgets                     |
| `design`               | The approved mockups: the specification for every screen                        |
| `docs`                 | Guides, plans, [decision records](docs/adr/) and explanation                    |

## How we work

Read [`AGENTS.md`](AGENTS.md) (it applies to people too), the
[contributor guide](docs/how-to/contribute.md) and the [glossary](GLOSSARY.md). To add a simulation, follow
[its guide](docs/how-to/add-a-simulation.md). Physics changes need a physics reviewer's approval.
