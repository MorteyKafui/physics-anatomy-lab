# Physics validation

Independent Python versions of each physics model, written with NumPy and SciPy rather than
ported from the TypeScript. CI runs both and they must agree (master plan, "Scientific
validation", levels 1 and 2).

- `pa_validation/pendulum.py` uses SciPy's complete elliptic integral for the exact period.
- `pa_validation/circuits.py` solves the Ohm's law and potentiometer circuits by modified
  nodal analysis with NumPy, galvanometer included, and finds balance points with SciPy.
  It also solves the potentiometer, ammeter and voltmeter practical (`terminal_pd_readings`)
  and 60 random networks of cells, resistors and leads (`random_network`), against which
  `solveNetwork` in `packages/physics` is checked.
- `pa_validation/hydrogen.py` solves the Schrödinger equation for hydrogen on a grid. `hydrogen.json` is
  its fixture; `packages/physics` must match its levels and lines to 1 part in 10⁶.
- `pa_validation/electron_beam.py` follows an electron through electric and magnetic fields with an
  adaptive solver. `electron-beam.json` is its fixture; `packages/physics` must match where the beam ends
  to 5 micrometres and its speed to 1 part in 10⁹.
- `pa_validation/decay.py` has the exact spread of how many nuclei are left, and times a tube's counts one
  by one. `decay.json` is its fixture; the runs of `packages/physics` must have the same mean and spread,
  and its tube must agree to 1%.
- `pa_validation/photoelectric.py` flies electrons across a tube against its field and adds up the
  current. `photoelectric.json` is its fixture; `packages/physics` must match it to 1 part in 10⁶.
- `pa_validation/heating_curve.py` follows the heat in ice until it has boiled away.
  `heating-curve.json` is its fixture; `packages/physics` must match its temperatures to 0.01 °C and
  its shares melted and boiled to 1 part in 10⁴.
- `pa_validation/floating.py` adds up a liquid's pressure over a block and a pin, and integrates the dent a
  pin makes. `floating.json` is its fixture; `packages/physics` must match it to 1 part in 10⁵.
- `pa_validation/ac_circuit.py` steps a resistor, a coil and a capacitor on an alternating supply through
  time until they settle. `ac-circuit.json` is its fixture; `packages/physics` must match it to 1 part
  in 10⁶.
- `pa_validation/induction.py` adds up a magnet's flux through a coil by angle, a coil's inductance from
  filaments, and integrates its current. `induction.json` is its fixture; `packages/physics` must match
  the flux to 1 part in 10⁶, the inductance to 1% and the current to 1 part in 1000.
- `pa_validation/wire_force.py` takes each block magnet as a current round its sides and adds up the
  Biot–Savart law. `wire-force.json` is its fixture; the pole sheets in `packages/physics` must match
  each field and force to 1 part in 10⁵.
- `pa_validation/capacitor.py` cuts two round plates into rings of charge, and integrates a capacitor's
  charging. `capacitor.json` is its fixture; Love's equation in `packages/physics` must match each
  capacitance to 1 part in 1000, and the charging to 10⁻⁹.
- `pa_validation/electrostatics.py` fits multipoles to charged spheres until each is at one potential, and
  gives each charged plate a Chebyshev series. `electrostatics.json` is its fixture; the images and strips in
  `packages/physics` must match its fields to 1 part in 1000 or so.
- `pa_validation/board.py` solves 40 boards of parts dropped at random, lamps and fuses among them, all
  of Kirchhoff's current law at once by Newton's method. `board.json` is its fixture; `solveBoard`
  and `fusesThatMelt` in `packages/physics` must match every current to 10⁻⁸ A.
- `pa_validation/lens.py` images with paraxial ray-transfer matrices.
- `pa_validation/mixtures.py` solves the energy balance by root-finding with SciPy.
- `pa_validation/calorimetry.py` integrates the lumped heat model of the method of mixtures
  (heat lost to the room, mixing, a lagging thermometer) as heat flows with SciPy's DOP853, and
  finds the thermometer's peak by event location. `calorimetry.json` is its fixture; the
  TypeScript's closed form must match it to 10⁻⁸ °C (the integrator's own error is about 10⁻⁹).
- `pa_validation/diffraction.py` integrates each slit's complex amplitude over its opening with
  SciPy's `quad` and adds the openings as phasors (or, with a which-slit detector, as
  intensities). `diffraction.json` is its fixture; `slitsIntensity` in `packages/physics` must
  match it to 10⁻¹⁰.
- `pa_validation/sonometer.py` finds the stretched string's natural frequencies as eigenvalues of
  the discretised wave equation (SciPy, Richardson-extrapolated), drives each mode as a complex
  amplitude, and finds the paper rider's resonance band by root-finding with `brentq`.
  `sonometer.json` is its fixture; `packages/physics` must match fₙ to 10⁻⁸ and the rest to 10⁻¹⁰
  or better.
- `pa_validation/ripple.py` integrates a column of water from the floor up for the length and speed of
  its waves, and solves one gap and one flat wall exactly with SciPy's Mathieu functions, and pairs of
  gaps and arcs with short panels taken to the limit. `ripple.json` is its fixture; `tankWaves` in
  `packages/physics` must match every height to 4 parts in 10⁴ of the bar's own.
- `pa_validation/fit.py` fits straight lines with SciPy's `linregress` and NumPy's least squares.
- `pa_validation/outliers.py` computes deleted residuals from the hat matrix and the Bonferroni
  critical value from `scipy.stats.t`.
- `pa_validation/sigfigs.py` counts significant figures with Python's `decimal` module.
- `scripts/make_fixtures.py` writes the fixtures: `pendulum.json`, `circuits.json`, `lens.json`,
  `mixtures.json`, `fit.json`, `sigfigs.json`, `student_t.json` and `outliers.json`. The
  TypeScript tests in `packages/physics` and `packages/analysis` read them and must match to 1
  part in 10¹² (pendulum) and 10¹⁰ (fits); significant figures must match exactly.
- `tests/` checks the Python model on its own and that the committed fixtures are current.

```powershell
uv sync
uv run pytest
uv run python -m scripts.make_fixtures   # after changing a model
```
