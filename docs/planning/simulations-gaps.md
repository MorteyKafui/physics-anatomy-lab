# The built simulations: what is missing, and what to add

- Status: approved by Mortey in chat, 24 December 2026, list and order
- Asked for: Mortey, 24 December 2026, in chat: fix the gaps in the simulations already built before
  building new ones, make them more interactive, and add what PhET and oPhysics have that ours do not
- Beside it: the [roadmap](./simulations-roadmap.md), which does not change. The 13 simulations still to
  come wait until this is done, and start from it

## In short

Ours already have what most of theirs do not: real apparatus, sound, a graph that follows, something to
find, and the place where the formula breaks. Three things are missing again and again:

1. **The formula with your numbers in it.** Only the Doppler effect has it.
2. **Named cases, one press away.** Lenses show it best: theirs name each object position and say what
   the image is like.
3. **Something to work out for yourself.** Theirs hide a value, ask for a guess, or set a target. Ours
   only ask you to find a set-up.

All three belong in the shared screen, so every simulation gets them, and so does every later one.

## How this was done

- **PhET** (read 24 December 2026): its list of 75 HTML5 physics simulations, then the labels of the
  controls and PhET's own model notes for those on our topics. Six were also opened and looked at.
- **oPhysics** (same day): the description of every simulation on our topics. Thirteen were also
  opened and looked at.
- **Ours:** each one's words, model and controls. "Covered" below means ours does it now, perhaps in
  another way.
- Features are described in our own words. No text, artwork or code was taken from either site, and none
  will be (decision D4).

Each gap is judged:

| Mark        | Meaning                                                                 |
| ----------- | ----------------------------------------------------------------------- |
| **Add**     | Worth building now                                                      |
| **Later**   | Worth having, but only once the first pass over all 15 is done          |
| **Covered** | Ours already does it, or teaches the same thing another way             |
| **No**      | Not in this simulation, with the reason. It may still be one of its own |

"Ours" in the "From" column is a gap found by reading our own screens, not on either site.

## The wider aim

Mortey, 24 December 2026: in time we build everything PhET and oPhysics have, and our own as well, in our
own style (ADR [0070](../adr/0070-every-topic-of-phet-and-ophysics.md)). A syllabus does not decide what a
simulation covers; it must explain and show the physics correctly. So a **No** below is about where a thing
belongs, not whether we want it.

## What belongs in the shared screen

| #   | Improvement                                                                                                                                                                                                                                                | From                                                                                         | Who gets it                             | Verdict |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------- | ------- |
| S1  | **What happens, everywhere.** The Doppler effect's block, made to work with any controls: the case in words, its formula, the formula with your numbers, what goes up or down, and why. Room for more than one formula, and each formula read out in words | Ours                                                                                         | All 15                                  | **Add** |
| S2  | **Named cases.** A row of buttons that each set the apparatus up as a case ("Object at 2F", "Boyle's law"). The one you are in stays lit, also when you get there by hand                                                                                  | PhET: collisions and solar system have set-ups to choose. oPhysics: names the case of a lens | Every one with cases: at least 10       | **Add** |
| S3  | **Work it out.** Three kinds of puzzle: find a hidden value and type it; guess what will happen, then see; change the apparatus until your graph lies on a given one. It says "yes" or "not yet, and here is a hint". No score, no timer, nothing kept     | PhET: hidden masses, gravity and materials, and a balancing game. oPhysics: a quiz to answer | All 15: at least one puzzle each        | **Add** |
| S4  | **Read the graph.** Drag along a graph against time to go to that moment: the apparatus goes there too, with the values beside it. It also steps back, which we cannot do today                                                                            | PhET: energy skate park, projectile, collisions. oPhysics: step back                         | The six with a run, and every later one | **Add** |
| S5  | **Energy as bars.** The energy graph can also be drawn as bars that rise and fall as it moves, with their total                                                                                                                                            | PhET: springs, skate park, collisions. oPhysics: spring                                      | Spring, trolley, collisions, planets    | **Add** |
| S6  | **A stopwatch** you start and stop yourself, on the apparatus's own time, so you can time ten bounces as in the lab                                                                                                                                        | PhET: most of its moving ones                                                                | Spring, trolley, projectile, planets    | **Add** |
| S7  | A table of what you recorded, beside the graph                                                                                                                                                                                                             | PhET: projectile data lab                                                                    | All                                     | Later   |
| S8  | Levels, stars and a timer                                                                                                                                                                                                                                  | PhET: balancing game                                                                         | None                                    | No      |

S8 is a no because a simulation has no marks (ADR 0049). S3 needs a short decision record: a puzzle that
says "yes" is close to a mark, so the record should say what it may and may not do.

**Room for it.** The shared screen is part of every simulation, so S3 and S4 load only when used. Each
is measured on a real build before its pull request, against 200 KB for the shell and 400 KB for a
simulation.

## Simulation by simulation

The formula block (S1) comes first in each table. Every simulation also gets a puzzle (S3); where it is
not a row of its own, the row says so.

### 1. Lenses

Looked at: PhET geometric optics; oPhysics convex and concave lenses, lens aberration, colour in lenses, the eye.

| What theirs has, or ours lacks                                                                                 | From     | Verdict                                                                                |
| -------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| 1/f = 1/u + 1/v and m = v/u with your numbers; power, P = 1/f, in dioptres                                     | Ours     | **Add**                                                                                |
| Diverging lenses, with a picture that is always upright, smaller and virtual                                   | Both     | **Add**                                                                                |
| Object positions by name: beyond 2F, at 2F, between F and 2F, at F, inside F, each with what the image is like | oPhysics | **Add.** With the 20 cm lens the bench stops at 2F, so it must reach further or say so |
| 2F marked on both sides of the lens                                                                            | Both     | **Add.** We mark the focus on both sides, but not 2F                                   |
| The three rays drawn in exams, as a choice beside our many rays                                                | Both     | **Add**                                                                                |
| The virtual picture itself, drawn where the light seems to come from                                           | Both     | Covered: drawn, with the light traced back to it                                       |
| Different objects to look at                                                                                   | PhET     | Covered: the letter F already shows upside down and left to right                      |
| Curvature and refractive index of the lens, instead of its focal length                                        | Both     | Later, for university: the lens maker's formula                                        |
| Light through the edge missing the focus                                                                       | oPhysics | Covered: Where the model breaks                                                        |
| Colours focusing at different places                                                                           | oPhysics | Covered in part: the prism shows why                                                   |
| Curved and flat mirrors                                                                                        | Both     | No, not here: a different bench. Curved mirrors are next in line on the roadmap        |
| The eye, and glasses for short and long sight                                                                  | oPhysics | No, not here: a simulation of its own, later                                           |
| Puzzle: find the focal length of an unmarked lens                                                              | S3       | **Add**                                                                                |

### 2. Resonance tube

Looked at: oPhysics air columns (two) and standing waves; PhET sound waves. PhET has no resonance tube.

| What theirs has, or ours lacks                                                                          | From     | Verdict                                                                |
| ------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------- |
| L = λ/4 − e and v = fλ with your numbers                                                                | Ours     | **Add**                                                                |
| A tube open at both ends: L = λ/2 − 2e, and every harmonic instead of only odd ones                     | oPhysics | **Add.** Needs a second figure: a tube with a sliding sleeve, no water |
| Go straight to the first, second or third resonance                                                     | oPhysics | **Add,** as named cases, once the first has been found by hand         |
| Why a closed end and an open end send sound back differently                                            | oPhysics | **Add,** as a line in What happens                                     |
| The first echo, the next and the next drawn apart: at resonance they all agree, and the sound builds up | oPhysics | **Add,** to our Two waves tool                                         |
| The tube's length as a share of the wavelength                                                          | oPhysics | **Add,** in What happens                                               |
| Air moving to and fro, pressure, and the two waves apart                                                | Both     | Covered                                                                |
| Two loudspeakers, a wall that reflects, and air pumped out of a box                                     | PhET     | No: a different apparatus. The ripple tank will show the first two     |
| Puzzle: find the note of an unmarked fork                                                               | S3       | **Add**                                                                |

### 3. Lamps in series and parallel

Looked at: PhET circuit construction kit (DC); oPhysics four lamps and three switches.

| What theirs has, or ours lacks                                                                                                           | From | Verdict                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V = IR, total resistance and power, P = IV, with your numbers                                                                            | Ours | **Add**                                                                                                                                                     |
| Mixed circuits: one lamp before two side by side; two in a row beside one                                                                | Both | **Add**                                                                                                                                                     |
| A switch in the main path and in a branch                                                                                                | Both | **Add** the main one. Unscrewing a lamp opens a branch                                                                                                      |
| A battery with resistance of its own, so its voltage drops when more is asked of it                                                      | PhET | **Add:** e.m.f. and internal resistance are on the syllabus                                                                                                 |
| Charge shown as electrons, or as conventional current                                                                                    | PhET | Later. Our drawing shows voltage as height, where electrons would seem to climb through the lamps: it needs a drawing of its own                            |
| Voltmeter and ammeter that can be put anywhere                                                                                           | PhET | **Add** in part: the voltmeter across a lamp or the battery. The side drawing gives every lamp's volts and current. Free probes belong to the circuit bench |
| Real lamps whose resistance rises                                                                                                        | PhET | Covered: ours are always real                                                                                                                               |
| Drawing any circuit; fuses, coins, resistors, circuit symbols                                                                            | PhET | No: this is the circuit bench, number 14 on the roadmap                                                                                                     |
| Puzzles: guess the brightest lamp in a mixed circuit, guess what unscrewing one of a pair does, and find a worn battery's own resistance | S3   | **Add**                                                                                                                                                     |

### 4. Mass on a spring

Looked at: PhET masses and springs, and Hooke's law; oPhysics mass on a spring, its energy, dropping a mass on it, harmonic motion.

| What theirs has, or ours lacks                                        | From     | Verdict                                                                                                                                            |
| --------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| F = kx, T = 2π√(m/k) and ½kA² with your numbers                       | Ours     | **Add**                                                                                                                                            |
| Two springs in series and in parallel, with their joint stiffness     | PhET     | **Add**                                                                                                                                            |
| Velocity and acceleration as arrows                                   | Both     | **Add.** We draw the two forces only                                                                                                               |
| The spring's unstretched length marked, and the stretch from it       | Both     | **Add**                                                                                                                                            |
| Energy split into moving, spring, height and lost to heat, as bars    | Both     | **Add** (S5). We draw moving, stored and their total                                                                                               |
| More or less damping                                                  | PhET     | **Add:** a magnet on the hanger beside an aluminium strip, far or near. Not a card: worked out, one small enough to clear the rule hardly slows it |
| Gravity on other worlds, two springs compared, slow motion            | PhET     | Covered: three places, and Record this keeps the last run behind                                                                                   |
| The link with going round in a circle                                 | oPhysics | Later: a small wheel turning beside the load                                                                                                       |
| A second mass dropped on as it moves                                  | oPhysics | No: hard to do with a real hanger, and it asks too much at once                                                                                    |
| Puzzle: weigh an unmarked mass; then find gravity on an unnamed world | S3       | **Add**                                                                                                                                            |

### 5. Glass block and prism

Looked at: PhET bending light; oPhysics reflection and refraction, prism colours, rainbows.

| What theirs has, or ours lacks                                                            | From | Verdict                                                                       |
| ----------------------------------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------- |
| n = sin i ÷ sin r, sin c = 1/n and the prism's n = sin½(A + D) ÷ sin½A, with your numbers | Ours | **Add**                                                                       |
| Real and apparent depth: a mark under the block seems nearer, n = real ÷ apparent         | Ours | **Add**                                                                       |
| Speed, wavelength and frequency inside the glass                                          | PhET | **Add:** What happens shows that the frequency alone stays the same           |
| Water round the block instead of air, so n₁ sin i = n₂ sin r                              | Both | **Add**                                                                       |
| The weak reflected ray, drawn as well as the bent one                                     | Both | Covered: it is drawn where it is strong enough to see, and its share is given |
| Any refractive index typed in                                                             | Both | No: ours are real materials                                                   |
| Protractor, light meter                                                                   | PhET | Covered: angles are marked and the shares are given                           |
| Circles, squares and several prisms at once                                               | PhET | Later: a round flask of water as a raindrop, for the rainbow                  |
| Puzzle: name an unmarked material by its refractive index                                 | S3   | **Add**                                                                       |

### 6. Projectile launcher

Looked at: PhET projectile motion, and projectile data lab; oPhysics projectile motion, four launches compared, the falling target.

| What theirs has, or ours lacks                                | From     | Verdict                                                                                     |
| ------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------- |
| Time of flight, greatest height and range with your numbers   | Ours     | **Add,** for a launch from bench level and from above it                                    |
| A target to hit, put where you like                           | PhET     | **Add,** as a puzzle that needs the formula: one shot, from a place it chooses              |
| A target that drops as the ball leaves                        | oPhysics | **Add:** it is a real lab demonstration, and shows the two motions do not affect each other |
| Named cases: level, 45°, a pair of angles with the same range | oPhysics | **Add**                                                                                     |
| Force and acceleration arrows                                 | PhET     | **Add:** they show that only gravity, and the air, act on it in flight                      |
| Time, distance and height at any point of the path            | PhET     | **Add** (S4)                                                                                |
| Gravity changed                                               | Both     | **Add:** Earth, Moon and Mars, as the spring has                                            |
| Several paths at once                                         | Both     | Covered on the graph; **add** the last paths to the bench too                               |
| Height above sea level, drag coefficient, pianos and pumpkins | PhET     | No: ours is a real launcher. Two balls and no air teach the same                            |
| Launches that scatter, and their statistics                   | PhET     | No: a lesson on statistics                                                                  |

### 7. Trolley on a ramp

Looked at: oPhysics friction on a slope, pulley and slope, motion graphs; PhET forces and motion, skate park. PhET has no HTML5 ramp.

| What theirs has, or ours lacks                                             | From     | Verdict                                                                                                    |
| -------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| a = g sin θ, F = μN and v² = u² + 2as with your numbers                    | Ours     | **Add**                                                                                                    |
| All the forces as arrows: weight, its two parts, the ramp's push, friction | oPhysics | **Add:** the biggest gap here                                                                              |
| Friction that holds and friction that rubs, each with its own μ            | oPhysics | **Add.** The model has both; the screen names neither                                                      |
| A choice of surfaces                                                       | Both     | **Add:** felt, wood and rubber. Wood's and rubber's μ come from published tables; felt's has no source yet |
| Pulled along by a hanging mass, so F = ma                                  | oPhysics | **Add,** as a fifth case with a level track, a pulley and a bench of its own                               |
| Draw a velocity graph and see the motion it means                          | oPhysics | **Add,** the other way round: change the ramp until your graph matches (S3)                                |
| Time to roll down, energy                                                  | PhET     | Covered; bars by S5                                                                                        |
| Tug of war, skate tracks of any shape                                      | PhET     | No: the roadmap leaves them out                                                                            |

### 8. Gas in a syringe

Looked at: PhET gas properties, and gases intro. oPhysics has none.

| What theirs has, or ours lacks                                                 | From | Verdict                                                                              |
| ------------------------------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------ |
| p₁V₁ = p₂V₂, V₁/T₁ = V₂/T₂, p₁/T₁ = p₂/T₂ and pV = nRT with your numbers       | Ours | **Add**                                                                              |
| Named cases that keep one thing fixed: Boyle's, Charles's and the pressure law | PhET | **Add:** with pressure held, the plunger slides by itself as the water warms         |
| A volume against temperature graph                                             | Ours | **Add,** to go with Charles's law                                                    |
| Counting blows on the wall over a time you choose                              | PhET | **Add:** we mark each blow but do not count                                          |
| Heavy and light molecules, and their speeds                                    | PhET | **Add:** helium or carbon dioxide in place of air, and air's own curve beside theirs |
| Pumping gas in, a lid that comes off                                           | PhET | Covered in part: the amount of air can be changed, and there is a tap                |
| Two gases mixing                                                               | PhET | No: diffusion is a different experiment                                              |
| Puzzle: find absolute zero from two readings                                   | S3   | **Add**                                                                              |

### 9. Laser and slits

Looked at: PhET wave interference; oPhysics double slit (two) and grating lab.

| What theirs has, or ours lacks                                                                           | From     | Verdict                                                                                |
| -------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| Bright: d sin θ = nλ. Dark: d sin θ = (n + ½)λ. Spacing: λD/d. With your numbers                         | Ours     | **Add**                                                                                |
| Go to a bright or dark stripe by its number, n                                                           | oPhysics | **Add,** as named cases                                                                |
| The light's path from each slit to the meter, with the extra part marked, and crests marked on the waves | oPhysics | **Add.** Our waves meet at the meter, but the two paths are not drawn                  |
| The width of each slit                                                                                   | PhET     | **Add:** one slit's own spread is λD/a, and today a is fixed                           |
| A grating by its lines per millimetre                                                                    | oPhysics | **Add,** as a slide to choose. Today it is only in Where the model breaks              |
| Waves seen from above between the slits and the screen                                                   | Both     | No, not here: the ripple tank, number 8 on the roadmap, shows it at a size you can see |
| Water and sound in place of light                                                                        | PhET     | No: the ripple tank again                                                              |
| Holes of other shapes                                                                                    | PhET     | Later: one round hole                                                                  |
| Puzzle: find the colour of a hidden laser with the ruler                                                 | S3       | **Add**                                                                                |

### 10. Vibrating string

Looked at: PhET wave on a string, normal modes; oPhysics standing waves on strings, reflection of pulses.

| What theirs has, or ours lacks                                       | From     | Verdict                                                                            |
| -------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------- |
| fₙ = (n/2l)√(T/μ) with your numbers                                  | Ours     | **Add**                                                                            |
| Choose the harmonic: one, two, three loops                           | Both     | **Add,** as named cases. Today you can only meet the second by luck or by a prompt |
| A vibrator that runs at any frequency, to walk up through many loops | oPhysics | **Add:** it can drive our wire in place of the fork                                |
| Several harmonics at once, as a plucked wire really has              | PhET     | **Add:** where you pluck sets the mixture, and you can hear it                     |
| Tension, thickness and length                                        | Both     | Covered                                                                            |
| One pulse sent along, coming back from a fixed or a loose end        | Both     | Later: a sonometer has no loose end, so it needs a rope                            |
| Damping, slow motion, ruler                                          | PhET     | Covered: damping in Where the model breaks, the ruler on the bench                 |
| Puzzle: find an unmarked load from the note                          | S3       | **Add**                                                                            |

### 11. Collisions on an air track

Looked at: PhET collision lab; oPhysics elastic and inelastic collisions, explosion, ballistic pendulum.

| What theirs has, or ours lacks                                                | From     | Verdict                                                                        |
| ----------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------ |
| m₁u₁ + m₂u₂ = m₁v₁ + m₂v₂, ½mv² and e with your numbers                       | Ours     | **Add**                                                                        |
| Named cases: equal masses, heavy into light, light into heavy, stick, head on | PhET     | **Add**                                                                        |
| Pushed apart from rest by a spring                                            | oPhysics | **Add:** recoil is on the syllabus, and air tracks do this with a burnt thread |
| The push on each glider while they touch, F and its time, so impulse is Δp    | PhET     | **Add,** with a graph of force against time                                    |
| The centre of mass, which moves steadily all through                          | Both     | **Add**                                                                        |
| Elasticity on a slider                                                        | Both     | Covered: three real bumpers                                                    |
| Energy as bars                                                                | Both     | **Add** (S5)                                                                   |
| Collisions on a flat table, up to four balls                                  | PhET     | No: an air track is a line                                                     |
| Ballistic pendulum                                                            | oPhysics | No: a different apparatus                                                      |
| Puzzle: find an unmarked glider's mass                                        | S3       | **Add**                                                                        |

### 12. Balancing a metre rule

Looked at: PhET balancing act; oPhysics stability and centre of mass.

| What theirs has, or ours lacks                                | From     | Verdict                                          |
| ------------------------------------------------------------- | -------- | ------------------------------------------------ |
| W₁d₁ = W₂d₂ with your numbers, the rule's own weight included | Ours     | **Add**                                          |
| Hold the rule level while you load it, guess, then let go     | PhET     | **Add:** it is the best use of a guess in all 15 |
| More than two loads                                           | PhET     | **Add:** one more, as exam questions have        |
| Unmarked loads to weigh by balancing                          | PhET     | **Add** (S3)                                     |
| Rulers, marks, forces shown                                   | PhET     | Covered                                          |
| Levels and stars                                              | PhET     | No (S8)                                          |
| Will it topple?                                               | oPhysics | No: blocks on a table, not a rule                |

### 13. Planets and orbits

Looked at: PhET Kepler's laws, gravity and orbits, my solar system; oPhysics elliptical orbits.

| What theirs has, or ours lacks                                                              | From | Verdict                                                   |
| ------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------------- |
| F = GMm/r², v = √(GM/r) and T² = 4π²a³/GM with your numbers                                 | Ours | **Add**                                                   |
| Named cases: circle, ellipse, just escaping, falling in; and the real Venus, Earth and Mars | Both | **Add.** Jupiter and beyond are past the 2 AU we allow    |
| Turn gravity off as it moves, and see it go straight                                        | PhET | **Add:** the clearest answer there is to our own question |
| A satellite round the Earth, up to one that stays over the same place                       | PhET | **Add:** the satellites in exam questions are the Earth's |
| The two foci, nearest and furthest points, and the ellipse's axes marked                    | PhET | **Add**                                                   |
| Equal areas, energy, speed and pull arrows                                                  | Both | Covered                                                   |
| Three or four bodies, slingshots                                                            | PhET | No: they have no formula to compare with                  |
| Puzzle: find a hidden star's mass from its planet's year                                    | S3   | **Add**                                                   |

### 14. Singing flask

Neither site has one. PhET's masses and springs is the nearest: the flask is a mass on a spring made of air.

| What ours lacks                                                                                     | From | Verdict                                             |
| --------------------------------------------------------------------------------------------------- | ---- | --------------------------------------------------- |
| f₀ = (c/2π)√(A/VL′) with your numbers                                                               | Ours | **Add**                                             |
| The match with a spring in What happens: the plug of air is the mass, the air shut in is the spring | Ours | **Add**                                             |
| The neck's width and length as controls, not only in Where the model breaks                         | Ours | Later: the figure's neck would have to change shape |
| Puzzle: how much water is in a covered flask? Listen and work it out                                | S3   | **Add**                                             |

### 15. Doppler effect

Looked at: oPhysics Doppler effect and sonic boom. PhET has none in HTML5.

| What theirs has, or ours lacks                                              | From     | Verdict                                                        |
| --------------------------------------------------------------------------- | -------- | -------------------------------------------------------------- |
| Formula, numbers, every case                                                | oPhysics | Covered: built on 24 December 2026, and theirs has fewer cases |
| A source faster than sound: the waves pile into a cone, and there is a boom | oPhysics | **Add,** as a ninth case with its own controls and graphs      |
| Puzzle: how fast was the siren? Work it out from the two pitches            | S3       | **Add:** this is how a speed trap works                        |

## The order to build in

One pull request each. Each simulation gets the formula block, its cases, the features marked **Add** and
its puzzle together, so nobody meets one half done.

| Step | What                                                        | Size | Why here                                                     |
| ---- | ----------------------------------------------------------- | ---- | ------------------------------------------------------------ |
| 1    | Shared: What happens everywhere, named cases (S1, S2)       | M    | Everything else uses them                                    |
| 2    | Lenses                                                      | L    | The biggest gap, and it proves step 1                        |
| 3    | Shared: work it out (S3), with its decision record          | M    | Better designed after one simulation has shown what it needs |
| 4    | Shared: read the graph, energy bars, stopwatch (S4, S5, S6) | M    | Before the moving ones, which all use them                   |
| 5    | Lamps                                                       | L    | On every syllabus; mixed circuits are what exams ask         |
| 6    | Trolley on a ramp                                           | M    | The forces are missing from a forces simulation              |
| 7    | Mass on a spring                                            | L    |                                                              |
| 8    | Projectile launcher                                         | L    |                                                              |
| 9    | Glass block and prism                                       | L    |                                                              |
| 10   | Gas in a syringe                                            | M    |                                                              |
| 11   | Resonance tube                                              | L    | Needs a new figure for the open tube                         |
| 12   | Collisions                                                  | M    |                                                              |
| 13   | Planets and orbits                                          | L    |                                                              |
| 14   | Laser and slits                                             | M    |                                                              |
| 15   | Vibrating string                                            | M    |                                                              |
| 16   | Balancing a metre rule                                      | M    |                                                              |
| 17   | Singing flask                                               | S    |                                                              |
| 18   | Doppler effect: its puzzle only                             | S    |                                                              |

Then the rows marked **Later** are looked at again, and only what is still wanted is built. After that,
the roadmap goes on from ripple tank.

S is the words and the shared blocks only. M adds to the model or the figure. L adds to both.

**Boards.** The named cases and the puzzle are new blocks on the shared screen, not new screens. They use
the screen's own buttons and boxes, and each is named as a difference in its pull request.

## Risks

| Risk                                                   | What we do                                                                                           |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| The panel gets long, above all on a phone              | The cases are one row, What happens stays short, and the puzzle is closed until asked for            |
| JavaScript limits                                      | Room is made first. The puzzle and the graph reader load when they are used                          |
| 150 KB offline for each simulation                     | A second figure (open tube, falling target) is measured before it is drawn in full                   |
| More models for the physics reviewer, who has 15 to do | New assumptions are listed in each pull request. Changed models are sent with the ones still waiting |
| 18 pull requests is a lot                              | The biggest gaps come early, and each step is finished on its own, so we can stop after any of them  |

## Where the facts come from

- PhET: [physics simulations](https://phet.colorado.edu/en/simulations/filter?subjects=physics&type=html)
  and the model notes in [its public repositories](https://github.com/phetsims).
- oPhysics: [ophysics.com](https://ophysics.com/), waves, light, kinematics, forces, conservation,
  rotation and E & M pages.
- What we say is on the syllabus is our understanding, and decides nothing (ADR 0070).
