# More simulations: the roadmap

- Status: approved by Mortey in chat, 23 December 2026, with planets and orbits added; merging the pull
  request that adds it accepts it
- Asked for: more simulations, like those on [PhET](https://phet.colorado.edu/) and
  [oPhysics](https://ophysics.com/)
- Since: ADR [0070](../adr/0070-every-topic-of-phet-and-ophysics.md) widens the aim to every topic; "left out" below now means "not yet"
- Rules it keeps: ADR 0049 (real apparatus, free, unmarked, offline) and ADR 0061 (one shared
  screen)

## In short

Add 25 simulations to the three we have, in four releases, after one release of groundwork.

**Seven are built before launch**, which makes ten with today's three. They give every main topic
something to explore: light, mechanics, electricity and heat, beside today's waves and sound. The other
18 come after launch, six at a time. Launch does not wait for any of them: one that is not finished
stays out of the menus. After each release we look at what worked and choose the next six again.

The groundwork cannot be skipped. **The offline pack is 3.99 MB of its 4 MB limit (pull request 250), so
not one more simulation fits today.**

## Decided

Mortey, 23 December 2026, in chat:

- **Start now**, without holding launch for it (ADR 0065). What is left before launch needs people and
  accounts (the physics reviewer, five testers, hosting), not building.
- **Offline by topic** (ADR 0066). The experiments are kept offline for everyone, as now. A simulation is
  kept once it has been opened, or with its whole topic when asked. Otherwise 25 more would take the pack
  to about 6 MB for every visitor.
- **A limit goes up only for a reason.** Room is made first. A raise needs a measured need and a decision
  record that says what was tried and what it costs a visitor.
- **Planets and orbits** joins the first release, drawn as the real bodies in space, because no bench can
  hold them (ADR 0065).

## What PhET and oPhysics have, and what we take

PhET lists 75 physics simulations in HTML5. oPhysics has about 100, in kinematics, forces,
conservation, waves, light, electricity and magnetism, rotation, fluids and modern physics. We take
the topics, never the code, pictures or words: we study PhET and do not copy it (decision D4), and
oPhysics allows its content for non-profit teaching only.

A topic is on this roadmap when all four are true:

1. **It is on the WASSCE syllabus**, or in first-year university physics.
2. **It has real apparatus** a school or university lab could own (ADR 0049), or is the real thing
   itself where no bench can hold it (ADR 0065).
3. **Changing something shows more than a formula does**: something hidden can be drawn, or heard.
4. **Its simple formula breaks somewhere you can reach**, because every simulation has Where the
   model breaks.

Ours differ from PhET's in the same three ways as today: real apparatus, a graph that follows the
bench, and the edge of the formula.

## Release 0: groundwork

| Item                              | What changes                                                                                                                                                  | Why it comes first                                                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Offline by topic                  | The service worker keeps a simulation when it is opened, and a topic when asked. The pack's test covers the core pack, and each simulation gets its own limit | There is 0.01 MB left                                                                                                              |
| One entry per simulation          | The menus, page, shelf, loaders, sounds and tests all read one list                                                                                           | A new simulation is now named in about 20 files outside its own folder, and sessions working side by side would clash in every one |
| Motion over time                  | The shared screen gains a run: release, pause, step, reset, and a graph drawn as time passes                                                                  | Today a graph shows a set-up, not a motion. The spring, projectile, trolley and capacitor all need it                              |
| The Simulations page by topic     | Topics as sections, search, and lighter card pictures. Needs a board                                                                                          | The page was drawn for three cards, and each picture is 44 to 105 KB compressed                                                    |
| Physics review of the first three | The reviewer approves the string, tube and flask models                                                                                                       | It is still open in Phase 9, and new models should not queue behind it                                                             |

## Release 1: something in every main topic

Size is relative: S reuses a model and simple apparatus, M needs one of them new, L needs both, or a
new way of working the bench.

| #   | Simulation                                     | What you change, and what you see                                                                     | Where the simple formula breaks                                     | Starts from                               | Size |
| --- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------- | ---- |
| 1   | **Laser and slits** (light)                    | Colour, slit spacing, number of slits, screen distance; the fringes, and the waves meeting            | Fringe spacing λD/d fails at the wide angles of a fine grating      | `diffraction.ts`, built and tested        | S    |
| 2   | **Lenses** (light)                             | Object distance, focal length, how much of the lens is open; the rays and the image                   | Rays through the lens's edge miss the focus, so the image blurs     | `lens.ts` and the lens experiment's bench | S    |
| 3   | **Mass on a spring** (mechanics)               | Load, spring, pull, planet; the forces, the energy and the motion's graph                             | The spring's own mass slows it                                      | New model; `gravity.ts`                   | M    |
| 4   | **Projectile launcher** (mechanics)            | Angle, speed, height, ball; the path and the two velocities                                           | Air resistance: 45° is no longer the best angle                     | New model                                 | L    |
| 5   | **Lamps in series and parallel** (electricity) | Lamps, cells, arrangement, a broken lamp; brightness and moving charge                                | A hot filament's resistance rises, so V/I is not constant           | `network.ts` and the Ohm's law meters     | M    |
| 6   | **Gas in a syringe** (heat)                    | Volume, temperature, amount of gas; the molecules and the pressure gauge                              | Pushed in fast, the gas heats up and pV is not constant             | New model                                 | M    |
| 7   | **Planets and orbits** (mechanics)             | Speed, distance, the masses of the star and planet; the path, the pull and equal areas in equal times | Kepler's law treats the star as fixed: a heavy planet swings it too | New model; `gravity.ts`                   | M    |

Build order: 1 and 2 first, because they need no new model and no motion over time, so they prove the
groundwork cheaply. Then 5, then 3, 4, 6 and 7 side by side.

**Release 1 is done when** all seven meet "How a simulation is built" in the master plan, the physics
reviewer has approved their models, each is inside its size limits, and a few people who know no
physics have each found the first thing to find without help.

## Releases 2 to 4: the order proposed, chosen again at each release

### Release 2: waves and motion

| #   | Simulation                        | What you explore                                              | Where the simple formula breaks                                 | Starts from             | Size |
| --- | --------------------------------- | ------------------------------------------------------------- | --------------------------------------------------------------- | ----------------------- | ---- |
| 8   | **Ripple tank**                   | Reflection, refraction, diffraction and interference in water | Wave speed depends on wavelength, not only depth                | Wavelab's wave model    | L    |
| 9   | **Moving siren** (Doppler effect) | Bunched wavefronts, and the pitch you hear                    | The low-speed rule fails as the source nears the speed of sound | Wavelab's Doppler model | M    |
| 10  | **Glass block and prism**         | Refraction, total internal reflection, colours                | The refractive index is not one number: it changes with colour  | New model               | M    |
| 11  | **Trolley on a ramp**             | Distance, velocity and acceleration graphs; friction          | Friction and the turning wheels take their share                | New model               | M    |
| 12  | **Collisions on an air track**    | Momentum and energy, bouncing and sticking                    | The track drags a little, and is never quite level              | New model               | M    |
| 13  | **Balancing a metre rule**        | Moments and centre of gravity                                 | The rule's own weight counts once the pivot leaves its centre   | New model               | S    |

### Release 3: electricity and magnetism

| #   | Simulation          | What you explore                                       | Where the simple formula breaks                                | Starts from                     | Size |
| --- | ------------------- | ------------------------------------------------------ | -------------------------------------------------------------- | ------------------------------- | ---- |
| 14  | **Circuit bench**   | Wire any circuit, right or wrong, and see what it does | A real voltmeter draws current and changes the circuit         | `network.ts`; needs a board     | L    |
| 15  | **Electric field**  | Lines and potential round charged spheres and plates   | Near spheres pull each other's charge out of place             | New model                       | L    |
| 16  | **Capacitor**       | Plate area and gap; charging and discharging           | The field spills past the edges as the gap widens              | New model                       | M    |
| 17  | **Force on a wire** | A current in a magnetic field, weighed on a balance    | The field reaches beyond the poles                             | Physics Bench's current balance | M    |
| 18  | **Magnet and coil** | Induced e.m.f., Lenz's law, a simple generator         | At high speed the coil's own inductance holds the current back | Physics Bench's Faraday model   | L    |
| 19  | **A.C. circuit**    | Resistor, inductor and capacitor; resonance            | A real inductor has resistance, so the peak has a limit        | New model                       | M    |

### Release 4: fluids, heat and modern physics

| #   | Simulation               | What you explore                                     | Where the simple formula breaks                                    | Starts from                   | Size |
| --- | ------------------------ | ---------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------- | ---- |
| 20  | **Floating and sinking** | Upthrust, density and flotation                      | Surface tension holds up small things that should sink             | New model                     | M    |
| 21  | **Ice to steam**         | The heating curve and latent heat                    | The beaker loses heat to the room                                  | `calorimetry.ts`              | M    |
| 22  | **Photoelectric effect** | Colour, brightness and metal; the stopping potential | The collector is a metal too, and shifts the reading               | New model                     | L    |
| 23  | **Radioactive decay**    | Half-life, chance, and a clicking counter            | With few nuclei the smooth curve fails, and a fast count is missed | New model                     | M    |
| 24  | **Electron beam**        | Bending by electric and magnetic fields; e/m         | Very fast electrons need relativity                                | New model                     | M    |
| 25  | **Light from hydrogen**  | Energy levels and the lines of the spectrum          | The nucleus moves too, which shifts every line slightly            | New model; the slits' grating | M    |

## Left out, and why

- **Quantum wells and atoms joining:** no bench apparatus to draw and nothing to see as it is, so ADRs
  0049 and 0065 rule them out.
- **Skate park, tug of war and games:** the trolley, spring and air track teach the same physics on
  real apparatus.
- **Vector, graph and circuit drawing tools:** they are tools, not simulations.
- **The simple pendulum:** already an experiment, with What if.
- **Next in line:** transformer, curved mirrors, U-tube, turning and rolling, X-rays.

## How each one is built

The master plan's "How a simulation is built" stands, one pull request at a time:

1. **Model:** `packages/physics`, its analytic tests and its Python twin in `validation/`. Wavelab and
   Physics Bench models are reviewed and rewritten, never imported.
2. **Figure:** the Anatomy kit, real materials, its loader and its card picture.
3. **Simulation:** its question, controls, tools, graph, at least three things to find, sounds, tour
   and Where the model breaks.
4. **Proof:** end to end, keyboard, screen reader, phone, offline and the size limits.

Models and figures for different simulations share no files, so they can be built side by side once
Release 0 has merged. Send the reviewer each release's models together, before their screens are
finished.

## Risks

| Risk                                                         | What we do                                                                                                                           |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Breadth: many simulations, none of them good                 | One release at a time; the next waits until the last is done                                                                         |
| The physics reviewer becomes the queue                       | One batch for each release; models come first                                                                                        |
| Slow phones struggle with ripples, molecules and field lines | Try the ripple tank and the syringe on the emulated benchmark phone before drawing their apparatus                                   |
| Launch slips                                                 | A simulation that is not finished stays out of the menus. Launch work always goes first                                              |
| The syllabus check is not from the official source           | Topics were checked against a third-party copy of the WAEC syllabus. A teacher should confirm them against the current one for Ghana |

## Where the numbers come from

- **Offline pack:** 3.99 MB, from pull request 250. The flask added about 0.06 MB (pull request 206) and
  the nine loaders about 0.02 MB each (pull request 238), so a new simulation is about 0.08 MB and 25 are
  about 2 MB. This is an estimate: figures have grown since.
- **PhET and oPhysics:** their own lists, read on 23 December 2026.
- **Files a simulation is named in:** a search of this repository for `helmholtz-resonator`.
