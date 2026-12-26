"""Write the fixtures in fixtures/ from the independent Python models.

pendulum.json  exact pendulum period (SciPy ellipk)        read by packages/physics
circuits.json  Ohm's law and potentiometer (NumPy MNA)    read by packages/physics
balance.json   a rule on a knife edge (lowest weight) read by packages/physics
collision.json two gliders that meet (stepped)    read by packages/physics
doppler.json   a siren that goes past (crests timed) read by packages/physics
ripple.json    waves in a ripple tank (Mathieu, panels) read by packages/physics
gas.json       air squeezed in a syringe (shells)   read by packages/physics
glass.json     light through glass (least time)     read by packages/physics
trolley.json   a trolley on a ramp (stepped)       read by packages/physics
pulled-trolley.json  a trolley pulled by a hanging mass (stepped)  read by packages/physics
lamp.json      filament lamps (warming to rest)    read by packages/physics
hydrogen.json  its levels and lines   read by packages/physics
electron-beam.json  a beam in fields     read by packages/physics
decay.json  radioactive decay          read by packages/physics
photoelectric.json  light on a metal    read by packages/physics
heating-curve.json  ice to steam        read by packages/physics
floating.json  blocks and pins        read by packages/physics
ac-circuit.json  an a.c. circuit      read by packages/physics
induction.json  a magnet and a coil    read by packages/physics
wire-force.json  a wire between two magnets    read by packages/physics
capacitor.json  two round plates, and charging    read by packages/physics
electrostatics.json  charged spheres and plates    read by packages/physics
board.json     circuits built by hand (nonlinear nodal analysis)    read by packages/physics
lens.json      converging lens (ray-transfer matrices)    read by packages/physics
mixtures.json  method of mixtures (SciPy brentq)          read by packages/physics
calorimetry.json  the lumped heat model (SciPy DOP853)    read by packages/physics
fit.json       straight-line fits (SciPy linregress)       read by packages/analysis
sigfigs.json   significant figures (Python decimal)        read by packages/analysis
student_t.json Student's t CDF and quantiles (SciPy)      read by packages/analysis
outliers.json  Bonferroni outlier test (hat matrix)       read by packages/analysis
review.json    the review's effects and the right way     read by packages/experiments
diffraction.json  N-slit far field (SciPy quad over openings)  read by packages/physics
resonance-tube.json  resonance tube (shooting the wave equation)  read by packages/physics
helmholtz.json the Helmholtz resonator (lumped mass-spring)  read by packages/physics
sonometer.json  vibrating string (SciPy eigenvalues, brentq)  read by packages/physics
model-limits.json  where the formulas break (ODE, FD, Bessel, chain)  read by packages/physics
"""

import itertools
import json
import math
from pathlib import Path

import numpy as np

from pa_validation import (
    ac_circuit,
    balance,
    board,
    capacitor,
    collision,
    decay,
    doppler,
    electron_beam,
    electrostatics,
    floating,
    gas,
    glass,
    heating_curve,
    hydrogen,
    induction,
    lamp,
    orbit,
    photoelectric,
    projectile,
    pulled_trolley,
    ripple,
    spring,
    trolley,
    wire_force,
)
from pa_validation import sonometer as sono
from pa_validation.calorimetry import Setup, air_cooled, peak, states
from pa_validation.circuits import (
    balance_length,
    ohms_law_readings,
    random_network,
    terminal_pd_readings,
)
from pa_validation.diffraction import intensity, which_slit
from pa_validation.fit import fit_line, fit_through_origin
from pa_validation.helmholtz import build_fixture as build_helmholtz
from pa_validation.lens import image, leaves_level, on_screen, power
from pa_validation.lens_exact import (
    axis_crossing,
    best_focus,
    defocus_blur,
    lens_for_focal_length,
    level_focus,
    paraxial_image,
)
from pa_validation.lens_parallax import ARCMIN, View, no_parallax, separation
from pa_validation.mixtures import final_temperature, solid_specific_heat
from pa_validation.model_check import model_check, x_intercept
from pa_validation.model_limits import build_fixture as build_model_limits
from pa_validation.outliers import critical_value, deleted_residuals, find_outlier
from pa_validation.pendulum import period_exact
from pa_validation.resonance_tube import (
    air_at,
    air_waves,
    echo_sum,
    open_tube,
    resonance_lengths,
    speed_of_sound,
)
from pa_validation.resonance_tube import loudness as tube_loudness
from pa_validation.review import reading_error_percent, right_way
from pa_validation.sigfigs import format_sig_figs, parse_figure, round_sig_figs
from pa_validation.slits_bench import (
    bright_fringe,
    brightness,
    grating_brightness,
    path_difference,
)
from pa_validation.uncertainty import intercept_sum, quoted, worst_case, worst_lines

FIXTURES = Path(__file__).resolve().parent.parent / "fixtures"

LENGTHS = [0.25, 0.5, 0.8, 1.0, 2.0]
# The lab's g and 9.81; standard gravity and the what-if places (packages/physics gravity.ts).
GRAVITY = [9.78, 9.81, 1.62, 9.80665, 3.71, 24.79]
AMPLITUDES_DEG = [0, 2, 5, 10, 30, 60, 90, 150, 179]


def build() -> dict[str, object]:
    cases = [
        {
            "length": length,
            "g": g,
            "amplitude": math.radians(a),
            "period": period_exact(length, g, math.radians(a)),
        }
        for length in LENGTHS
        for g in GRAVITY
        for a in AMPLITUDES_DEG
    ]
    return {
        "model": "simple pendulum, exact period, SciPy ellipk",
        "units": {"length": "m", "g": "m s^-2", "amplitude": "rad", "period": "s"},
        "cases": cases,
    }


# Datasets shaped like the v1 experiments' graphs. Values are written out, not generated, so the
# fixture never depends on a random-number library's version.
FIT_DATASETS: list[dict[str, object]] = [
    {
        "name": "pendulum: T² against l (the table mockup's readings)",
        "x": [1.0, 0.9, 0.8, 0.7, 0.6],
        "y": [(t / 20) ** 2 for t in (40.1, 38.1, 35.9, 33.5, 31.1)],
        "throughOrigin": True,
    },
    {
        "name": "Ohm's law: V against I",
        "x": [0.10, 0.20, 0.30, 0.40, 0.50, 0.60],
        "y": [0.52, 1.01, 1.49, 2.03, 2.48, 3.02],
        "throughOrigin": True,
    },
    {
        "name": "converging lens: 1/v against 1/u (cm⁻¹)",
        "x": [1 / u for u in (20.0, 25.0, 30.0, 40.0, 50.0)],
        "y": [1 / v for v in (60.2, 37.4, 30.1, 26.8, 25.0)],
        "throughOrigin": False,
    },
    {
        "name": "cooling: θ against t",
        "x": [0, 60, 120, 180, 240, 300, 360],
        "y": [80.0, 76.9, 74.1, 71.0, 68.2, 65.1, 62.3],
        "throughOrigin": False,
    },
    {"name": "exact line y = 3x + 2", "x": [1, 2, 3, 4, 5], "y": [5, 8, 11, 14, 17]},
    {"name": "two points", "x": [1, 3], "y": [2, 8]},
]


def build_fit() -> dict[str, object]:
    cases = []
    for data in FIT_DATASETS:
        xs = [float(v) for v in data["x"]]  # type: ignore[union-attr]
        ys = [float(v) for v in data["y"]]  # type: ignore[union-attr]
        case: dict[str, object] = {
            "name": data["name"],
            "x": xs,
            "y": ys,
            "line": fit_line(xs, ys),
        }
        if data.get("throughOrigin"):
            case["throughOrigin"] = fit_through_origin(xs, ys)
        cases.append(case)
    return {"model": "least squares, SciPy linregress and NumPy lstsq", "cases": cases}


# An uncertainty as it is quoted, with the ones whose rounding changes the figure they start with.
QUOTED_UNCERTAINTIES = (
    0.082, 0.0138, 1.6, 0.25, 0.0049, 12.0, 0.196, 1.95, 0.0199, 0.96, 0.0097, 23.0, 96.0, 104.0,
)  # fmt: skip

SIGFIG_INPUTS = [
    "123", "1002", "2.50", "0.0045", "45.30", "0.500", "3.0e8", "1200", "10", "0", "0.00",
    "100.", "5.", ".5", "-0.0045", "1,200", "54.30", "54", "7.000", "0.010", "1.0E-3",
    "300.0", "6.02e23", "2500.", "0.1", "90", "390", "980", "4180", "0100",
]  # fmt: skip

# (value, figures), kept to magnitudes where both apps write plain decimals and away from exact
# ties, where binary rounding could legitimately go either way.
FORMAT_CASES = [
    (0.5, 3), (228.64, 3), (9.996, 3), (0.0045678, 3), (3.14159, 4), (2.71828, 2),
    (0.06667, 2), (980.665, 3), (0.00123, 2), (1.0, 3), (0.4183, 2),
]  # fmt: skip


# Exact ties, each side of zero: a half goes away from it.
ROUND_CASES = [(4150.0, 2), (-4150.0, 2), (12.5, 2), (-12.5, 2), (-0.625, 2), (-2.4, 1)]


def build_sigfigs() -> dict[str, object]:
    return {
        "model": "significant figures, Python decimal and format(…, '#.ng')",
        "parse": [{"raw": raw, **parse_figure(raw)} for raw in SIGFIG_INPUTS],
        "round": [{"value": v, "n": n, "rounded": round_sig_figs(v, n)} for v, n in ROUND_CASES],
        "format": [{"value": v, "n": n, "text": format_sig_figs(v, n)} for v, n in FORMAT_CASES],
    }


def build_circuits() -> dict[str, object]:
    """Ohm's law readings, and potentiometer balance lengths with the galvanometer in circuit."""
    ohms = []
    for emf, internal, rheostat, resistor, voltmeter in itertools.product(
        [1.5, 3.0], [0.5, 1.0], [0.0, 5.0, 20.0], [2.2, 10.0], [math.inf, 1000.0, 20000.0]
    ):
        ohms.append(
            {
                "emf": emf,
                "internalResistance": internal,
                "rheostat": rheostat,
                "resistor": resistor,
                # JSON has no infinity: null is an ideal voltmeter.
                "voltmeterResistance": None if math.isinf(voltmeter) else voltmeter,
                **ohms_law_readings(emf, internal, rheostat, resistor, voltmeter),
            }
        )

    drivers = [
        {
            "driverEmf": 2.0,
            "driverInternalResistance": 0.05,
            "seriesResistance": 0.0,
            "wireResistance": 4.0,
            "wireLength": 1.0,
        },
        {
            "driverEmf": 2.0,
            "driverInternalResistance": 0.1,
            "seriesResistance": 2.0,
            "wireResistance": 4.0,
            "wireLength": 1.0,
        },
        {
            "driverEmf": 2.2,
            "driverInternalResistance": 0.05,
            "seriesResistance": 1.0,
            "wireResistance": 3.0,
            "wireLength": 1.0,
        },
    ]
    balances = []
    for driver, emf, internal, load in itertools.product(
        drivers, [1.02, 1.08, 1.5, 1.8], [0.5, 2.0], [math.inf, 2.0, 5.0, 10.0]
    ):
        balances.append(
            {
                "driver": driver,
                "testEmf": emf,
                "testInternalResistance": internal,
                "load": None if math.isinf(load) else load,
                "galvanometerResistance": 50.0,
                "balanceLength": balance_length(driver, emf, internal, load, 50.0),
            }
        )
    terminal = []
    for emf, internal, resistor, wire, (ammeter, voltmeter), jockey, key in itertools.product(
        [1.5, 3.0],
        [0.5, 1.5],
        [1.0, 2.0],
        [2.0, 4.0],
        [(0.0, math.inf), (0.05, 5000.0), (0.2, 1000.0)],
        [None, 0.0, 0.4, 0.6, 0.8, 1.0],
        [True, False],
    ):
        terminal.append(
            {
                "emf": emf,
                "internalResistance": internal,
                "resistor": resistor,
                "wireResistance": wire,
                "wireLength": 1.0,
                "ammeterResistance": ammeter,
                # JSON has no infinity: null is an ideal voltmeter.
                "voltmeterResistance": None if math.isinf(voltmeter) else voltmeter,
                "jockey": jockey,
                "keyClosed": key,
                **terminal_pd_readings(
                    emf, internal, resistor, wire, 1.0, ammeter, voltmeter, jockey, key
                ),
            }
        )
    rng = np.random.default_rng(2026)
    networks = [random_network(rng) for _ in range(60)]
    return {
        "model": "DC circuits, modified nodal analysis (NumPy) and SciPy brentq",
        "units": {"emf": "V", "resistance": "ohm", "current": "A", "length": "m"},
        "ohmsLaw": ohms,
        "potentiometer": balances,
        "terminalPd": terminal,
        "networks": networks,
    }


def build_balance() -> dict[str, object]:
    """A 120 g metre rule, plain or with a plate, let go level on its stand."""
    cases = []
    for middle in (0.0, 0.1, -0.25):
        for loads in (
            [],
            [(0.1, -0.2, 0.008), (0.05, 0.4, 0.008)],
            [(0.2, -0.15, 0.008), (0.05, 0.3, 0.008)],
            [(0.06, 0.12, 0.008)],
            [(0.04, 0.3, 0.02), (0.02, -0.4, 0.008), (0.19, 0.03, 0.008)],
        ):
            for seconds in (0.15, 0.6):
                case = {
                    "rule": 0.12,
                    "length": 1.0,
                    "middle": middle,
                    "below": 0.02,
                    "loads": loads,
                    "damping": 0.02,
                    "seconds": seconds,
                }
                cases.append({**case, **balance.run(**case)})
    return {
        "model": "the tilt where all the weights lie lowest, and motion from the energy",
        "units": {"distance": "m", "time": "s", "mass": "kg", "angle": "rad"},
        "cases": cases,
    }


def build_collision() -> dict[str, object]:
    """Gliders of 100 g to 500 g, 13 cm long, on a track that drags and may tilt."""
    cases = []
    for masses in ((0.2, 0.2), (0.1, 0.5), (0.4, 0.15)):
        for speeds in ((0.6, 0.0), (0.4, -0.5), (0.2, 0.5)):
            for give_back in (0.97, 0.5, 0.0):
                for tilt in (0.0, 0.003):
                    case = {
                        "masses": masses,
                        "places": (0.35, 1.15),
                        "speeds": speeds,
                        "length": 0.13,
                        "give_back": give_back,
                        "drag": 0.004,
                        "tilt": tilt,
                        "seconds": 1.8,
                    }
                    cases.append({**case, **collision.run(**case)})
    return {
        "model": "each glider's own motion, with damped springs for bumpers, stepped through",
        "units": {"distance": "m", "time": "s", "mass": "kg"},
        "cases": cases,
        "pushes": [
            {
                "masses": masses,
                "closing": closing,
                "give_back": e,
                "stiffness": k,
                "squeezed": squeezed,
                **collision.push(masses, closing, e, k, squeezed),
            }
            for masses in ((0.2, 0.2), (0.6, 0.2), (0.2, 0.5))
            for closing, e, k, squeezed in (
                (0.4, 0.97, 2000.0, 0.0),
                (1.6, 0.5, 20000.0, 0.0),
                (0.8, 0.0, 8000.0, 0.0),
                (0.0, 1.0, 300.0, 0.0141),
            )
        ],
    }


def build_pulled_trolley() -> dict[str, object]:
    """A trolley on a level track, on wheels or a pad, pulled by 50 to 300 g over a pulley."""
    cases = []
    for total in (0.8, 1.8):
        for rubbing, holding in ((0.003, 0.003), (0.12, 0.15), (0.2, 0.3)):
            for hanging in (0.05, 0.1, 0.3):
                case = {
                    "mass": round(total - hanging, 6),
                    "wheels": 0.048,
                    "rubbing": rubbing,
                    "holding": holding,
                    "hanging": hanging,
                    "start": 0.3,
                    "landing": 0.95,
                    "bottom": 1.8,
                }
                journey = pulled_trolley.run(**case)
                forces = pulled_trolley.solve(case["mass"], 0.048, rubbing, hanging, 9.80665)
                found = {**journey, "tension": forces["tension"], "a": forces["acceleration"]}
                # Stepped through to about ten figures; rounded so that it is the same everywhere.
                cases.append(
                    {
                        **case,
                        **{k: v if isinstance(v, str) else round(v, 7) for k, v in found.items()},
                    }
                )
    return {
        "model": "an equation for each body, solved for the thread's pull; stepped with events",
        "units": {"distance": "m", "time": "s", "mass": "kg", "force": "N"},
        "cases": cases,
    }


def build_doppler() -> dict[str, object]:
    """A siren on 160 m of track, heard from beside it, or by a listener who moves as well."""
    cases = []
    for pitch, speed in ((700, 0), (700, 30), (300, 114), (1000, 250), (500, 300)):
        for aside in (2, 20, 60):
            for share in (0.1, 0.5, 0.6, 0.95):
                case = {
                    "pitch": pitch,
                    "speed": speed,
                    "start": -80.0,
                    "along": 0.0,
                    "aside": aside,
                    "sound": 343.2,
                    "seconds": share * 160 / max(speed, 30),
                    "walks": 0.0,
                }
                cases.append({**case, **doppler.run(**case)})
    # Toward, away and past each other, and one after the other.
    for speed, walks in ((0, -30), (0, 250), (30, -30), (-60, 45), (100, 100), (250, -250)):
        for aside in (0, 20):
            case = {
                "pitch": 600,
                "speed": speed,
                "start": -40.0,
                "along": 30.0,
                "aside": aside,
                "sound": 343.2,
                "seconds": 0.1,
                "walks": walks,
            }
            cases.append({**case, **doppler.run(**case)})
    places = {"time": 6, "past": 4, "from": 2, "after": 3, "before": 3}
    booms = [
        {
            "pitch": 700,
            "speed": speed,
            "start": -80.0,
            "aside": aside,
            "sound": 343.2,
            "later": later,
        }
        for speed in (400, 480, 700)
        for aside in (5, 10, 45)
        for later in (0.01, 0.1)
    ]
    return {
        "model": "crests sent one by one and timed as they arrive",
        "units": {"distance": "m", "time": "s", "pitch": "Hz"},
        "cases": cases,
        # Rounded to what a search on a grid can tell, so that it is the same on every computer.
        "booms": [
            {
                **case,
                **{key: round(v, places[key]) for key, v in doppler.boom(**case).items()},
            }
            for case in booms
        ],
    }


def build_ripple() -> dict[str, object]:
    """A 36 cm by 24 cm ripple tank: its waves, and what barriers, walls and an edge do to them."""
    waves = [
        {
            "frequency": f,
            "depth": h,
            # The group speed is a difference of frequencies, and the fading rests on it.
            **{key: float(f"{v:.6g}") for key, v in ripple.wave(f, h).items()},
        }
        for f in (1, 5, 10, 20)
        for h in (0.001, 0.0025, 0.005, 0.008, 0.015)
    ]
    edges = [
        {
            "frequency": f,
            "depth": 0.008,
            "shallow": h,
            "angle": angle,
            **{key: float(f"{v:.6g}") for key, v in ripple.over_edge(f, 0.008, h, angle).items()},
        }
        for f in (5, 10, 20)
        for h in (0.0015, 0.004)
        for angle in (0.0, 0.5, 1.0)
    ]
    return {
        "model": "a column of water integrated; Mathieu functions; panels taken to the limit",
        "units": {"length": "m", "speed": "m/s", "k": "rad/m", "fade": "1/m", "angle": "rad"},
        "waves": waves,
        "edges": edges,
        "tanks": ripple.tanks(),
    }


def build_gas() -> dict[str, object]:
    """Air in a 60 ml syringe, 26.7 mm across inside, squeezed to half its volume."""
    radius = 0.01335
    moles = 101325 * 50e-6 / (gas.R * 293.15)
    return {
        "model": "ideal gas in round shells of one pressure, each conducting to the next (BDF)",
        "units": {"pressure": "Pa", "volume": "m3", "temperature": "K", "time": "s"},
        "radius": radius,
        "still": [
            {"moles": n, "kelvin": t, "volume": v, "pressure": gas.pressure(n, t, v)}
            for n in (0.0005, 0.002)
            for t in (273.15, 363.15)
            for v in (20e-6, 60e-6)
        ],
        "speeds": [
            {"kelvin": t, "average": gas.average_speed(t)} for t in (273.15, 293.15, 363.15)
        ],
        "squeezes": [
            {
                "moles": moles,
                "wall": wall,
                "from": v0,
                "to": v0 / 2,
                "seconds": seconds,
                **gas.squeeze(moles, wall, radius, v0, v0 / 2, seconds),
            }
            for wall, v0 in ((293.15, 50e-6), (353.15, 60e-6))
            for seconds in (0.05, 0.5, 2.0, 10.0, 30.0, 120.0)
        ],
        # A light gas that conducts heat well, and a heavy one that does not.
        "others": [
            {
                "gas": name,
                "average": round(gas.average_speed(293.15, molar_mass), 6),
                "squeezes": [
                    {
                        "moles": moles,
                        "wall": 293.15,
                        "from": 50e-6,
                        "to": 25e-6,
                        "seconds": seconds,
                        "temperature": round(
                            gas.squeeze(
                                moles,
                                293.15,
                                radius,
                                50e-6,
                                25e-6,
                                seconds,
                                gamma=gamma,
                                conductivity=conductivity,
                            )["temperature"],
                            2,
                        ),
                    }
                    for seconds in (0.05, 0.5, 2.0, 10.0)
                ],
            }
            for name, molar_mass, gamma, conductivity in (
                ("helium", 0.0040026, 5 / 3, 0.1557),
                ("co2", 0.04401, 1.29, 0.0168),
            )
        ],
    }


def build_glass() -> dict[str, object]:
    """Crown and flint glass, acrylic and water (refractiveindex.info), and rays through them."""
    sellmeier = {
        "crown": [
            (1.03961212, 6.00069867e-3),
            (0.231792344, 2.00179144e-2),
            (1.01046945, 103.560653),
        ],
        "flint": [
            (1.73759695, 1.3188707e-2),
            (0.313747346, 6.23068142e-2),
            (1.89878101, 155.23629),
        ],
        "acrylic": [(0.99654, 7.87e-3), (0.18964, 2.191e-2), (0.00411, 3.85727)],
        "water": [
            (5.684027565e-1, 5.101829712e-3),
            (1.726177391e-1, 1.821153936e-2),
            (2.086189578e-2, 2.620722293e-2),
            (1.130748688e-1, 1.069792721e1),
        ],
    }
    angles = (5.0, 30.0, 50.0, 75.0)
    return {
        "model": "least time (Fermat) for the paths; matched fields for the reflected share",
        "units": {"angle": "degree", "length": "mm", "wavelength": "nm"},
        "index": [
            {"material": m, "nm": nm, "index": glass.index(c, nm)}
            for m, c in sellmeier.items()
            for nm in (410.0, 486.1, 587.6, 656.3, 700.0)
        ],
        "surface": [
            {
                "index": n,
                "angle": i,
                "inside": glass.bent(1, n, i),
                "reflected": glass.reflected(1, n, i),
                "shift": glass.shift(n, 64, i),
                "depth": glass.seen_depth(n, 64, i),
            }
            for n in (1.33, 1.52, 1.78)
            for i in angles
        ],
        "prism": [
            {"index": n, "angle": i, "deviation": glass.deviation(n, 60, i)}
            for n, i in ((1.33, 30.0), (1.33, 60.0), (1.52, 35.0), (1.52, 49.0), (1.52, 75.0))
        ],
        # A block of acrylic, glass or flint in water, by the angle that takes the least time.
        "in_water": [
            {"index": n, "water": 1.333, "angle": i, "inside": glass.bent(1.333, n, i)}
            for n in (1.49, 1.517, 1.785)
            for i in angles
        ],
        "dish": [
            {
                "index": 1.333,
                "radius": 112,
                "from": at,
                "along": way,
                "out": glass.through_dish(1.333, 112, at, way),
            }
            for at, way in (
                ((0.0, 0.0), (0.6, -0.8)),
                ((30.0, -64.0), (0.6, -0.8)),
                ((60.0, -64.0), (0.0, -1.0)),
                ((-8.0, -40.0), (0.96, -0.28)),
            )
        ],
    }


def build_trolley() -> dict[str, object]:
    """A trolley of 0.5 kg or 1.5 kg on a ramp, let go or pushed up it, on wheels or a felt pad."""
    cases = []
    for mass, rubbing, holding in ((0.5, 0.003, 0.003), (1.5, 0.003, 0.003), (0.5, 0.12, 0.15)):
        for degrees in (2.0, 7.0, 12.0, 20.0):
            for start, push in ((0.3, 0.0), (1.5, 0.8), (1.5, 1.9)):
                case = {
                    "mass": mass,
                    "wheels": 0.048,
                    "rubbing": rubbing,
                    "holding": holding,
                    "slope": float(np.radians(degrees)),
                    "start": start,
                    "push": push,
                    "top": 0.15,
                    "bottom": 1.85,
                }
                cases.append({**case, **trolley.run(**case)})
    return {
        "model": "body and wheels solved together for the grip; stepped through with events",
        "units": {"distance": "m", "time": "s", "mass": "kg", "slope": "rad", "force": "N"},
        "cases": cases,
        "forces": [
            {
                "mass": mass,
                "wheels": 0.048,
                "rubbing": rubbing,
                "slope": float(np.radians(degrees)),
                "way": way,
                **trolley.forces(mass, 0.048, rubbing, float(np.radians(degrees)), way),
            }
            for mass, rubbing in ((0.5, 0.003), (1.5, 0.12), (0.75, 0.2))
            for degrees in (1.0, 8.0, 20.0)
            for way in ("down", "up", "still")
        ],
    }


def build_hydrogen() -> dict[str, object]:
    nuclei = {"hydrogen": 1836.152673426, "heavy": 3670.482967655, "positronium": 1.0}
    return {
        "model": "the radial Schrodinger equation solved on a grid, with the nucleus moving",
        "units": {"energy": "eV", "wavelength": "m", "nucleus": "electron masses"},
        "levels": [
            {"n": n, "nucleus": mass, "energy": hydrogen.level(n, mass)}
            for mass in nuclei.values()
            for n in (1, 2, 3, 5, 7)
        ],
        "lines": [
            {
                "from": upper,
                "to": lower,
                "nucleus": mass,
                "wavelength": hydrogen.line(upper, lower, mass),
            }
            for mass in nuclei.values()
            for upper, lower in ((2, 1), (3, 2), (4, 2), (7, 2), (4, 3))
        ],
    }


def build_electron_beam() -> dict[str, object]:
    long, half = 0.1, 0.025
    return {
        "model": "gamma for the speed; an adaptive solver for the path",
        "units": {"length": "m", "speed": "m/s"},
        "long": long,
        "half": half,
        "speeds": [
            {"volts": v, "speed": electron_beam.speed(v)} for v in (500.0, 5e3, 5e4, 5e5, 5e6)
        ],
        "paths": [
            {
                "volts": volts,
                "electric": electric,
                "magnetic": magnetic,
                "end": electron_beam.path_end(volts, electric, magnetic, long, half),
            }
            for volts in (800.0, 3000.0, 5000.0, 2e5)
            for electric, magnetic in (
                (0.0, 0.0),
                (12_000.0, 0.0),
                (-50_000.0, 0.0),
                (0.0, 0.6e-3),
                (0.0, -2.1e-3),
                (25_000.0, 0.8e-3),
            )
        ],
        "coils": {"turns": 320, "radius": 0.068, "current": 0.3}
        | {"field": electron_beam.coil_field(320, 0.068, 0.3)},
    }


def build_decay() -> dict[str, object]:
    return {
        "model": "binomial spread; arrivals timed one by one; the window added up",
        "units": {"time": "s", "rate": "1/s"},
        "left": [
            {"nuclei": n, "halfLife": 70.0, "t": t} | decay.left_after(n, 70.0, t)
            for n in (20, 1000, 100_000)
            for t in (14.0, 70.0, 210.0)
        ],
        "shown": [
            {"arriving": rate, "dead": 2e-4, "shown": decay.shown(rate, 2e-4)}
            for rate in (20.0, 200.0, 1000.0, 4000.0)
        ],
        "window": [
            {"radius": 0.01, "distance": d, "share": decay.window_share(0.01, d)}
            for d in (0.005, 0.01, 0.03, 0.1)
        ],
    }


def build_photoelectric() -> dict[str, object]:
    cases = [
        {
            "wavelength": wavelength,
            "power": 0.005,
            "plate": plate,
            "collector": collector,
            "volts": volts,
            "current": photoelectric.current(wavelength, 0.005, plate, collector, volts),
        }
        for wavelength in (185.0, 254.0, 405.0, 650.0)
        for plate, collector in ((2.36, 2.36), (2.36, 4.65), (4.33, 2.9))
        for volts in (-4.0, -1.5, -0.4, 0.0, 0.7, 2.5)
    ]
    stops = [
        {
            "wavelength": wavelength,
            "plate": plate,
            "collector": collector,
            "volts": photoelectric.stops_at(wavelength, plate, collector),
        }
        for wavelength in (185.0, 254.0, 405.0)
        for plate, collector in ((2.36, 2.36), (2.36, 4.65))
    ]
    return {
        "model": "each electron flown across against the field, and the current added up",
        "units": {"wavelength": "nm", "work function": "eV", "current": "A"},
        "cases": cases,
        "stops": stops,
    }


def build_heating_curve() -> dict[str, object]:
    runs = []
    for mass, start, watts, loss, end in (
        (0.2, -20.0, 300.0, 0.5, 2400.0),
        (0.2, -20.0, 300.0, 0.0, 2400.0),
        (0.1, -5.0, 60.0, 0.5, 9000.0),
        (0.3, -30.0, 500.0, 0.1, 3000.0),
        (0.1, 0.0, 30.0, 0.5, 9000.0),
    ):
        times = [end * share for share in (0.02, 0.07, 0.13, 0.2, 0.31, 0.44, 0.6, 0.8, 0.97)]
        runs.append(
            {
                "mass": mass,
                "start": start,
                "power": watts,
                "loss": loss,
                "room": 20.0,
                "times": times,
                "moments": heating_curve.heat_after(mass, start, watts, loss, 20.0, times),
            }
        )
    return {
        "model": "one heat content followed through every stage by an ODE solver",
        "units": {"temperature": "degC", "lost": "J"},
        "runs": runs,
    }


def build_floating() -> dict[str, object]:
    g = 9.81
    blocks = []
    for density in (240.0, 917.0, 2700.0, 7870.0):
        for liquid in (789.0, 998.0, 13546.0):
            for down in (0.0, 0.013, 0.04, 0.1):
                blocks.append(
                    {
                        "density": density,
                        "liquid": liquid,
                        "down": down,
                        "answer": floating.hung(0.0036, 0.04, density, liquid, down, g),
                    }
                )
    pins = [
        {
            "radius": radius,
            "contact": contact,
            "held": floating.pin_held(radius, contact, 0.0728, 998.0, g),
        }
        for radius in (1e-4, 5e-4, 2e-3, 1e-2)
        for contact in (float(np.pi / 3), float(np.pi / 2), 2.0)
    ]
    return {
        "model": "pressure added up over each face; the dent integrated from far off",
        "units": {"force": "N", "held": "N/m"},
        "g": g,
        "block": {"area": 0.0036, "height": 0.04},
        "surface": {"tension": 0.0728, "liquid": 998.0},
        "blocks": blocks,
        "pins": pins,
    }


def build_ac_circuit() -> dict[str, object]:
    cases = []
    for hertz in (20.0, 120.0, 225.0, 226.0, 500.0):
        for ohms in (5.0, 100.0):
            for henries, coil_ohms in ((None, 0.0), (0.05, 3.0)):
                for farads in (None, 10e-6):
                    given = {
                        "volts": 6.0,
                        "hertz": hertz,
                        "ohms": ohms,
                        "henries": henries,
                        "coilOhms": coil_ohms,
                        "farads": farads,
                    }
                    answer = ac_circuit.settled(6.0, hertz, ohms, henries, coil_ohms, farads)
                    cases.append(given | {"answer": answer})
    return {
        "model": "stepped through time until it settles, then a sine fitted",
        "units": {"current": "A", "phase": "rad"},
        "cases": cases,
    }


def build_induction() -> dict[str, object]:
    magnet = {"radius": 0.008, "length": 0.05, "remanence": 0.4}
    coil = {"radius": 0.02, "turns": 600, "ohms": 40.0, "henries": 0.03}
    spots = [-0.1, -0.05, -0.03, -0.025, -0.01, 0.0, 0.004, 0.02, 0.04, 0.08]
    runs = []
    for speed in (0.5, 3.0, 15.0):
        times = [share * 0.3 / speed for share in (0.3, 0.41, 0.45, 0.5, 0.56, 0.62, 0.8)]
        runs.append(
            {
                "speed": speed,
                "start": -0.15,
                "times": times,
                "currents": induction.pushed_current(magnet, coil, speed, -0.15, times),
            }
        )
    return {
        "model": "surface current by angle; filaments; LSODA",
        "units": {"length": "m", "flux": "Wb", "current": "A"},
        "magnet": magnet,
        "coil": coil,
        "flux": [
            {"radius": b, "z": z, "flux": induction.bar_flux(0.008, 0.05, 0.4, b, z)}
            for b in (0.012, 0.02, 0.05)
            for z in spots
        ],
        "inductance": [
            {
                "turns": 300,
                "radius": b,
                "side": side,
                "henries": induction.coil_inductance(300, b, side),
            }
            for b, side in ((0.02, 0.006), (0.02, 0.01), (0.05, 0.01))
        ],
        "runs": runs,
    }


def build_wire_force() -> dict[str, object]:
    cases = []
    for gap in (0.02, 0.03, 0.05):
        m = {"length": 0.06, "height": 0.04, "depth": 0.012, "gap": gap, "remanence": 0.4}
        spots = np.array([[0, 0, 0], [0.02, 0.004, 0.01], [0.035, 0, 0], [0.05, 0.005, -0.03]])
        cases.append(
            {
                "magnets": m,
                "field": [
                    {"at": list(p), "b": list(b)}
                    for p, b in zip(
                        spots.tolist(), wire_force.field(m, spots).tolist(), strict=True
                    )
                ],
                "forces": [
                    {"wire": w, "angle": a, "force": wire_force.force(m, w, 1, a)}
                    for w in (0.01, 0.04, 0.06, 0.1)
                    for a in (np.pi / 2, 1.2)
                    # Turned any further, a long wire would go through a magnet.
                    if w * np.cos(a) < gap - 0.002
                ]
                + [{"wire": 0.015, "angle": 0.5, "force": wire_force.force(m, 0.015, 1, 0.5)}],
            }
        )
    return {
        "model": "Biot-Savart over the current round each magnet, by Gauss quadrature",
        "units": {"length": "m", "field": "T", "force": "N for 1 A"},
        "cases": cases,
    }


def build_capacitor() -> dict[str, object]:
    return {
        "model": "rings of charge with elliptic integrals; charging integrated by DOP853",
        "units": {"length": "m", "capacitance": "F", "volts": "V", "current": "A"},
        "plates": [
            {"radius": a, "gap": d, "capacitance": capacitor.disc_capacitance(a, d)}
            for a in (0.05, 0.1, 0.15)
            for d in (0.002, 0.005, 0.01, 0.02, 0.05)
        ],
        "charging": [
            {
                "emf": emf,
                "ohms": ohms,
                "farads": farads,
                "from": start,
                "t": share * ohms * farads,
                **capacitor.charging(emf, ohms, farads, start, share * ohms * farads),
            }
            for emf, start in ((9.0, 0.0), (0.0, 9.0), (6.0, 2.0))
            for ohms, farads in ((1e4, 1e-3), (4.7e4, 2.2e-4))
            for share in (0.1, 1.0, 5.0)
        ],
    }


def build_electrostatics() -> dict[str, object]:
    """Spheres of radius 1 with k = 1, and plates 1 V apart, at points round each."""
    sets = {
        "two alike": [(-2, 0, 1), (2, 0, 1)],
        "opposite, near": [(-1.25, 0, 1), (1.25, 0, -1)],
        "unequal, near": [(-1.125, 0, 10), (1.125, 0, 1)],
        "one uncharged": [(-1.5, 0, 1), (1.5, 0, 0)],
        "three": [(-3, 0, 5), (2, 1, -3), (0, 4, 2)],
        "three, near": [(-1.5, 0, 4), (1.5, 0, 4), (0, 2.6, -6)],
    }
    round_them = [(0, 1.6), (0.3, -2.2), (-4, 3), (3.4, -1.5), (0, 6)]
    spheres = []
    for name, each in sets.items():
        s = electrostatics.Spheres([(float(x), float(y), float(q)) for x, y, q in each], 1)
        assert s.off < 2e-4, name
        clear = [
            p for p in round_them if all(np.hypot(p[0] - x, p[1] - y) > 1.1 for x, y, _ in each)
        ]
        spheres.append(
            {
                "name": name,
                "spheres": [{"x": x, "y": y, "q": q} for x, y, q in each],
                "points": [
                    dict(zip(("x", "y", "ex", "ey", "v"), (*p, *s.at(*p)), strict=True))
                    for p in clear
                ],
                "forces": [list(s.force_on(i)) for i in range(len(each))],
            }
        )
    points = [(0, 0), (0.02, 0.05), (0, 0.095), (0.01, 0.1), (0, 0.12), (0.09, 0), (-0.12, 0.13)]
    return {
        "model": "multipoles fitted by least squares; Chebyshev series on each plate",
        "units": {"spheres": "radius 1, k = 1", "plates": "m, V"},
        "spheres": spheres,
        "plates": [
            {
                "width": 0.2,
                "gap": gap,
                "volts": 1000,
                "points": [
                    dict(zip(("x", "y", "ex", "ey", "v"), (*p, *f), strict=True))
                    for p, f in zip(
                        points, electrostatics.plates(0.2, gap, 1000, points), strict=True
                    )
                ],
            }
            for gap in (0.05, 0.1, 0.16)
        ],
    }


def build_board() -> dict[str, object]:
    """Boards of 5 by 4 posts with parts dropped on them at random, most of them wrongly wired."""
    rng = np.random.default_rng(2026)
    return {
        "model": "node potentials by Newton's method on Kirchhoff's current law",
        "units": {"current": "A", "ohms": "ohm"},
        "lamp": {"volts": 6.0, "amps": 0.06, "temperature": 2300.0},
        "boards": [board.solved(board.scatter(rng)) for _ in range(40)],
    }


def build_lamp() -> dict[str, object]:
    """The school's 6 V, 0.06 A lamp, its filament at 2300 K, on cells of 1.5 V and 0.25 ohm."""
    label = (6.0, 0.06, 2300.0)
    return {
        "model": "tungsten filament warmed to rest; circuit by root-finding; Planck by quadrature",
        "units": {"volts": "V", "current": "A", "temperature": "K"},
        "lamp": {"volts": label[0], "amps": label[1], "temperature": label[2]},
        "alone": [
            {"volts": v, "temperature": lamp.settle(*label, v)}
            for v in (0.1, 0.5, 1.5, 3.0, 4.5, 6.0, 7.0)
        ],
        "circuits": [
            {
                "cells": cells,
                "internalResistance": inside,
                "lamps": n,
                "join": join,
                **lamp.circuit(*label, 1.5 * cells, inside * cells, n, join),
            }
            for cells in (1, 4)
            for inside in (0.25, 4.0)
            for n, join in (
                *((n, join) for n in (1, 2, 3) for join in ("series", "parallel")),
                (3, "then"),
                (3, "beside"),
            )
        ],
        "light": [
            {"temperature": t, "share": lamp.visible(t, label[2])}
            for t in (1000.0, 1500.0, 1800.0, 2200.0, 2300.0)
        ],
    }


def build_lens() -> dict[str, object]:
    cases = []
    for f in (10.0, 15.0, 20.0, -10.0, -15.0, -20.0):
        for u in (5.0, 8.0, 12.0, 15.0, 20.0, 25.0, 30.0, 40.0, 60.0, 100.0):
            if u != f:
                cases.append({"objectDistance": u, "focalLength": f, **image(u, f)})
    return {
        "model": "thin lens, paraxial ray-transfer matrices, real-is-positive",
        "units": {"distance": "cm"},
        "cases": cases,
        "rays": [
            {
                "objectHeight": y,
                "lensHeight": h,
                "objectDistance": u,
                "focalLength": f,
                "screenDistance": s,
                "lands": on_screen(y, h, u, f, s),
            }
            for f in (10.0, 20.0, -15.0)
            for u in (5.0, 10.0, 25.0, 40.0)
            for s in (8.0, 30.0, 50.0)
            for y, h in ((0.8, 1.8), (-1.0, 0.5), (0.8, -2.0))
        ],
        "leavesLevel": [
            {
                "objectHeight": 0.8,
                "objectDistance": u,
                "focalLength": f,
                "lensHeight": leaves_level(0.8, u, f),
            }
            for f in (10.0, 15.0, -10.0, -20.0)
            for u in (5.0, 12.0, 25.0, 40.0)
        ],
        "powers": [{"focalLength": f, "power": power(f)} for f in (0.1, 0.15, 0.2, -0.15, -0.2)],
    }


def build_lens_exact() -> dict[str, object]:
    """The approved school lens (docs/content/converging-lens-brief.md): f = 15.0 cm, n = 1.52,
    4.0 cm across, traced exactly, and the thin lens's blur on the screen."""
    lens = lens_for_focal_length(15.0, 1.52, 4.0)
    positions = [20.0, 25.0, 30.0, 35.0, 40.0, 60.0]
    return {
        "model": "biconvex spherical lens, 3-D vector Snell's law; best focus by least RMS spread",
        "units": {"distance": "cm"},
        "lens": {
            "focalLength": 15.0,
            "index": 1.52,
            "aperture": 4.0,
            "edge": 0.1,
            "radius": lens.radius,
            "thickness": lens.thickness,
        },
        "rays": [
            {"objectDistance": u, "height": h, "crossing": axis_crossing(lens, u, h)}
            for u in positions
            for h in (0.25, 0.5, 1.0, 1.5, 1.9)
        ],
        "images": [
            {
                "objectDistance": u,
                "paraxial": paraxial_image(lens, u),
                "bestFocus": best_focus(lens, u),
            }
            for u in positions
        ],
        "level": [
            {
                "focalLength": f,
                "height": h,
                "crossing": level_focus(lens_for_focal_length(f, 1.52, 4.0), h),
            }
            for f in (10.0, 15.0, 20.0, -10.0, -15.0, -20.0)
            for h in (0.25, 0.5, 1.0, 1.5, 1.9)
        ],
        "blur": [
            {
                "objectDistance": u,
                "focalLength": f,
                "screenDistance": s,
                "aperture": 4.0,
                "diameter": defocus_blur(u, f, s, 4.0),
            }
            for f in (15.0, -15.0)
            for u in (10.0, 20.0, 30.0, 40.0)
            for s in (20.0, 24.0, 30.0, 45.0, 60.0, 80.0)
        ],
    }


def build_lens_parallax() -> dict[str, object]:
    """No parallax with two optical pins (Experiment 96, brief decisions 8 to 11): the approved
    lens, the eye 25 cm behind the image, 1 minute of arc, and the head moving 0.5 cm either side
    of the axis, as far as the lens allows, and 0.5 cm either side of a place 1.0 cm off it."""
    lens = lens_for_focal_length(15.0, 1.52, 4.0)
    xs = [20.0, 30.0, 40.0, 50.0]
    views = {
        "approved": View(25.0, 0.5, ARCMIN),
        "fullHead": View(25.0, math.inf, ARCMIN),
        "offAxis": View(25.0, 0.5, ARCMIN, centre=1.0),
    }
    angles = []
    for u in xs:
        v = paraxial_image(lens, u)
        eye = v + 25.0
        for pin in (0.98 * v, v, 1.02 * v):
            for h in (0.1, 0.3, 0.5, -0.3):
                angles.append(
                    {
                        "objectDistance": u,
                        "pin": pin,
                        "eye": eye,
                        "head": h,
                        "angle": separation(lens, u, pin, eye, h),
                    }
                )
    places = []
    for name, view in views.items():
        for u in xs:
            r = no_parallax(lens, u, view)
            places.append(
                {
                    "view": name,
                    "objectDistance": u,
                    "eyeBehind": view.eye_behind,
                    "head": view.head if math.isfinite(view.head) else None,
                    "centre": view.centre,
                    "acuity": view.acuity,
                    **{k: r[k] for k in ("at", "residual", "from", "to")},
                    "reach": r["head"],
                }
            )
    return {
        "model": "biconvex spherical lens, 3-D vector Snell's law; the ray to the eye by Brent's "
        "method, the head's travel at 401 places, SciPy's bounded minimiser",
        "units": {"distance": "cm", "angle": "rad"},
        "lens": {"focalLength": 15.0, "index": 1.52, "aperture": 4.0, "edge": 0.1},
        "angles": angles,
        "places": places,
    }


SOLIDS = {"copper": 390.0, "aluminium": 900.0, "iron": 450.0, "brass": 380.0}


def build_mixtures() -> dict[str, object]:
    cases = []
    for (name, c), solid_mass, water_mass, cold, calorimeter_mass in itertools.product(
        SOLIDS.items(), [0.05, 0.1], [0.1, 0.2], [25.0, 30.0], [0.0, 0.05]
    ):
        bodies = [(solid_mass, c, 100.0), (water_mass, 4200.0, cold)]
        if calorimeter_mass:
            bodies.append((calorimeter_mass, 390.0, cold))
        final = final_temperature(bodies)
        cases.append(
            {
                "solid": name,
                "solidMass": solid_mass,
                "solidSpecificHeatCapacity": c,
                "solidTemperature": 100.0,
                "waterMass": water_mass,
                "calorimeterMass": calorimeter_mass,
                "calorimeterSpecificHeatCapacity": 390.0,
                "initialTemperature": cold,
                "finalTemperature": final,
                "recoveredSpecificHeatCapacity": solid_specific_heat(
                    solid_mass, 100.0, water_mass, calorimeter_mass, 390.0, cold, final
                ),
            }
        )
    return {
        "model": "method of mixtures, energy balance solved with SciPy brentq",
        "units": {"mass": "kg", "specificHeatCapacity": "J kg^-1 K^-1", "temperature": "degC"},
        "waterSpecificHeatCapacity": 4200.0,
        "cases": cases,
    }


def build_student_t() -> dict[str, object]:
    from scipy import stats

    dfs = [1, 2, 3, 4, 5, 7, 10, 20, 50]
    ps = [0.9, 0.95, 0.975, 0.99, 0.995, 0.999, 0.9999]
    ts = [-3.0, -1.0, 0.0, 0.5, 1.0, 2.0, 4.0, 10.0]
    return {
        "model": "Student's t, scipy.stats.t",
        "quantiles": [{"p": p, "df": df, "t": float(stats.t.ppf(p, df))} for df in dfs for p in ps],
        "cdf": [{"t": t, "df": df, "p": float(stats.t.cdf(t, df))} for df in dfs for t in ts],
    }


OUTLIER_DATASETS: list[dict[str, object]] = [
    {
        "name": "pendulum: T² against l, clean (the table mockup)",
        "x": [1.0, 0.9, 0.8, 0.7, 0.6],
        "y": [(t / 20) ** 2 for t in (40.1, 38.1, 35.9, 33.5, 31.1)],
    },
    {
        "name": "8 readings, one 3 units off",
        "x": [1, 2, 3, 4, 5, 6, 7, 8],
        "y": [2 * x + (3 if x == 5 else 0.05 * (x % 2)) for x in range(1, 9)],
    },
    {
        "name": "Ohm's law, one reading 10× (a unit slip)",
        "x": [0.10, 0.20, 0.30, 0.40, 0.50, 0.60],
        "y": [0.52, 1.01, 14.9, 2.03, 2.48, 3.02],
    },
    {
        "name": "Ohm's law, clean",
        "x": [0.10, 0.20, 0.30, 0.40, 0.50, 0.60],
        "y": [0.52, 1.01, 1.49, 2.03, 2.48, 3.02],
    },
    {
        "name": "cooling, one misread",
        "x": [0, 60, 120, 180, 240, 300, 360],
        "y": [80.0, 76.9, 74.1, 61.0, 68.2, 65.1, 62.3],
    },
    {
        "name": "10 readings, mild scatter, no outlier",
        "x": list(range(1, 11)),
        "y": [1.02, 1.98, 3.05, 3.97, 5.01, 6.04, 6.95, 8.02, 8.99, 10.03],
    },
]


def build_outliers() -> dict[str, object]:
    cases = []
    for data in OUTLIER_DATASETS:
        xs = [float(v) for v in data["x"]]  # type: ignore[union-attr]
        ys = [float(v) for v in data["y"]]  # type: ignore[union-attr]
        cases.append(
            {
                "name": data["name"],
                "x": xs,
                "y": ys,
                "deletedResiduals": deleted_residuals(xs, ys),
                "critical": critical_value(len(xs)),
                "outlier": find_outlier(xs, ys),
            }
        )
    return {
        "model": "Bonferroni outlier test, hat matrix and scipy.stats.t",
        "alpha": 0.05,
        "cases": cases,
    }


def build_review() -> dict[str, object]:
    """The bench swings through 8°; lengths are the ones a run might time."""
    amplitude = math.radians(8)
    errors = [
        {
            "count": count,
            "countedFromOne": from_one,
            "percent": reading_error_percent(count, from_one),
        }
        for count in [10, 15, 19, 20]
        for from_one in [False, True]
    ]
    runs = []
    for g in GRAVITY:
        for lengths in [[0.8], [0.8, 0.85], [0.6, 0.7, 0.8, 0.9, 1.0]]:
            runs.append({"roomG": g, "lengths": lengths, **right_way(g, amplitude, lengths)})
    return {
        "model": "review: timing errors and the right way (SciPy ellipk and linregress)",
        "amplitudeDeg": 8,
        "errors": errors,
        "runs": runs,
    }


def build_calorimetry() -> dict[str, object]:
    """The method of mixtures with heat lost, mixing and a lagging thermometer (Experiment 62,
    brief decisions 1 to 5): 50 g of water at 65 °C into V g of water in a 50 g copper
    calorimeter at 28 °C, lagged and covered (1% a minute), stirred (5 s), and a thermometer
    lagging 8 s; then not stirred (2 minutes), not covered (8% a minute), tap water cooler than
    the room, a thermometer with no lag, no loss at all, and the lag equal to the difference's
    decay time, where the closed form changes."""
    water, copper = 4200.0, 390.0
    k = 0.01 / 60
    times = [0.0, 1.0, 5.0, 10.0, 30.0, 60.0, 120.0, 300.0, 600.0]

    def case(name, v, *, room=28.0, tap=28.0, loss=k, mixing=5.0, lag=8.0):
        hot = {"mass": 0.050, "specificHeatCapacity": water, "temperature": 65.0}
        cold = [
            {"mass": v / 1000, "specificHeatCapacity": water, "temperature": tap},
            {"mass": 0.050, "specificHeatCapacity": copper, "temperature": tap},
        ]
        s = Setup(
            0.050 * water, 65.0, v / 1000 * water + 0.050 * copper, tap, room, loss, mixing, lag
        )
        return {
            "name": name,
            "hot": hot,
            "cold": cold,
            "room": room,
            "loss": loss,
            "mixing": mixing,
            "lag": lag,
            "times": times,
            "states": states(s, times),
            "peak": peak(s),
        }

    cases = [case("approved", v) for v in (40, 50, 60, 70, 80)]
    cases += [case("not stirred", v, mixing=120.0) for v in (40, 70)]
    cases += [case("not covered", v, loss=8 * k) for v in (40, 70)]
    cases += [
        case("tap cooler than the room", 50, room=30.0, tap=26.0),
        case("no lag", 50, lag=0.0),
        case("no loss", 50, loss=0.0),
        case("lag equal to the mixing decay", 50, lag=1 / (k + 1 / 5.0)),
    ]
    # Experiment 64 (decisions 6 to 10): a 100 g solid from boiling water into 50 g of water in the
    # same calorimeter, sharing its heat in 10 s stirred; carried through the air at 5% a minute.
    air = 0.05 / 60

    def solid(name, metal, c, *, transfer=0.0, film=0.0, water_g=50.0, loss=k, mixing=10.0):
        hot_t = air_cooled(100.0, 28.0, air, transfer)
        hot = [{"mass": 0.100, "specificHeatCapacity": c, "temperature": hot_t}]
        if film:
            hot.append({"mass": film / 1000, "specificHeatCapacity": water, "temperature": hot_t})
        cold = [
            {"mass": water_g / 1000, "specificHeatCapacity": water, "temperature": 28.0},
            {"mass": 0.050, "specificHeatCapacity": copper, "temperature": 28.0},
        ]
        s = Setup(
            0.100 * c + film / 1000 * water,
            hot_t,
            water_g / 1000 * water + 0.050 * copper,
            28.0,
            28.0,
            loss,
            mixing,
            8.0,
        )
        return {
            "name": name,
            "metal": metal,
            "transfer": transfer,
            "airLoss": air,
            "hot": hot,
            "cold": cold,
            "room": 28.0,
            "loss": loss,
            "mixing": mixing,
            "lag": 8.0,
            "times": times,
            "states": states(s, times),
            "peak": peak(s),
        }

    metals = {"copper": 390.0, "brass": 380.0, "iron": 450.0, "aluminium": 900.0}
    cases += [solid("solid", m, c) for m, c in metals.items()]
    cases += [
        solid("solid, slow transfer", "copper", 390.0, transfer=30.0),
        solid("solid, boiling water carried in", "copper", 390.0, film=1.0),
        solid("solid, water splashed out", "copper", 390.0, water_g=47.0),
        solid("solid, not stirred", "copper", 390.0, mixing=120.0),
        solid("solid, lid off", "copper", 390.0, loss=8 * k),
    ]
    return {"cases": cases}


def build_model_check() -> dict[str, object]:
    """The model check's verdict on synthetic readings: a line like T² against l, and a curve."""
    xs = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0]
    k = 4.024
    line = [k * x for x in xs]
    careful = 0.012

    def noisy(
        seed: int, base: list[float], sd: float, offset: float = 0.0, scale: float = 1.0
    ) -> list[float]:
        rng = np.random.default_rng(seed)
        return [round(scale * b + offset + float(rng.normal(0, sd)), 4) for b in base]

    ts = [0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0]
    cooling = [28.0 + 12.0 * (1 - math.exp(-t / 0.4)) * math.exp(-t / 60) for t in ts]
    cases = []

    def case(
        name: str,
        x: list[float],
        y: list[float],
        model: list[float],
        careful: float,
        slope: float | None = None,
        curve: bool = False,
    ) -> None:
        entry: dict[str, object] = {
            "name": name,
            "x": x,
            "y": y,
            "model": model,
            "careful": careful,
            "curve": curve,
        }
        if slope is not None:
            entry["modelSlope"] = slope
        entry["check"] = model_check(x, y, model, careful, slope, curve)
        cases.append(entry)

    case("careful", xs, noisy(1, line, careful), line, careful, k)
    case("shifted by an end correction", xs, noisy(1, line, careful, offset=0.04), line, careful, k)
    case("tilted by a miscount", xs, noisy(1, line, careful, scale=1.05), line, careful, k)
    case("scattered by poor timing", xs, noisy(1, line, 0.06), line, careful, k)
    case(
        "smoother than care allows, a small shift",
        xs,
        noisy(1, line, 0.002, offset=0.006),
        line,
        careful,
        k,
    )
    case("no model slope", xs, noisy(1, line, careful, scale=1.05), line, careful)
    case("a curve, careful", ts, noisy(1, cooling, 0.05), cooling, 0.05, curve=True)
    case(
        "a curve, shifted down", ts, noisy(1, cooling, 0.05, offset=-0.6), cooling, 0.05, curve=True
    )
    case("a curve, scattered", ts, noisy(1, cooling, 0.3), cooling, 0.05, curve=True)
    case("too few points", xs[:2], line[:2], line[:2], careful, k)
    intercepts = [
        {"name": name, "x": x, "y": y, "xIntercept": x_intercept(x, y)}
        for name, x, y in [
            (
                "Ohm's law: I against V",
                [2.30, 2.10, 2.00, 1.90, 1.80, 1.70],
                [0.46, 0.60, 0.66, 0.72, 0.78, 0.86],
            ),
            ("a line far from its x intercept", [1.0, 2.0, 3.0, 4.0], [10.2, 11.9, 14.1, 15.8]),
            ("a falling line", [0.1, 0.2, 0.3, 0.4, 0.5], [4.9, 4.1, 2.95, 2.1, 1.0]),
        ]
    ]
    return {
        "model": "NumPy least squares, decision 5 as amended",
        "factor": 2,
        "cases": cases,
        "xIntercepts": intercepts,
    }


def build_uncertainty() -> dict[str, object]:
    """Worst-case propagation through the labs' own formulas, written both ways."""
    cases = [
        ("T from t", "t / 20", "t / 20", {"t": 31.08}, {"t": 0.05}),
        ("T squared", "T²", "T**2", {"T": 1.554}, {"T": 0.0025}),
        (
            "g from l and T",
            "4π²l / T²",
            "4*pi**2*l/T**2",
            {"l": 0.8, "T": 1.794},
            {"l": 0.0005, "T": 0.00125},
        ),
        ("a rise", "θ₂ − θ₁", "b - a", {"a": 28.0, "b": 45.5}, {"a": 0.05, "b": 0.05}),
        ("a reciprocal", "1 / u", "1/u", {"u": 30.0}, {"u": 0.05}),
        ("a product", "x * y", "x*y", {"x": 30.0, "y": 30.2}, {"x": 0.05, "y": 0.2}),
        ("a square root", "sqrt(l)", "sqrt(l)", {"l": 0.8}, {"l": 0.0005}),
        ("a logarithm", "ln(V)", "log(V)", {"V": 2.3}, {"V": 0.025}),
        (
            "the hot solid's c by the book's equation",
            "(e*k + (f - e)*w)*(h - a)/(s*(b - h))",
            "(e*k + (f - e)*w)*(h - a)/(s*(b - h))",
            {
                "s": 100.0,
                "e": 50.0,
                "f": 100.0,
                "a": 28.0,
                "h": 38.3,
                "b": 100.0,
                "k": 390.0,
                "w": 4200.0,
            },
            {"s": 0.1, "e": 0.1, "f": 0.1, "a": 0.05, "h": 0.05},
        ),
    ]
    out = []
    for name, ts, py, values, us in cases:
        # θ₂ − θ₁ in the labs' syntax; SymPy gets plain names for the same symbols.
        ts_values = {"θ₁": values["a"], "θ₂": values["b"]} if name == "a rise" else values
        ts_us = {"θ₁": us["a"], "θ₂": us["b"]} if name == "a rise" else us
        out.append(
            {
                "name": name,
                "formula": ts,
                "values": ts_values,
                "uncertainties": ts_us,
                **worst_case(py, values, us),
            }
        )
    quotes = [{"u": u, **quoted(u)} for u in QUOTED_UNCERTAINTIES]
    lines = [
        {"name": name, "x": x, "y": y, "dx": dx, "dy": dy, **worst_lines(x, y, dx, dy)}
        for name, x, y, dx, dy in [
            (
                "rising",
                [0.6, 0.7, 0.8, 0.9, 1.0],
                [2.415, 2.835, 3.218, 3.640, 4.032],
                [0.0005] * 5,
                [0.0078, 0.0025, 0.0045, 0.0153, 0.0040],
            ),
            (
                "falling",
                [1.65, 1.8, 1.9, 2.0, 2.1, 2.3],
                [0.89, 0.8, 0.72, 0.66, 0.6, 0.46],
                [0.025] * 6,
                [0.01] * 6,
            ),
        ]
    ]
    sums = [
        {"name": name, "x": x, "y": y, "sum": intercept_sum(x, y)}
        for name, x, y in [
            (
                "the lens, 1/v against 1/u",
                [0.05, 0.04, 0.0333, 0.0286, 0.025],
                [0.0174, 0.0273, 0.0339, 0.0387, 0.0424],
            ),
            ("a steep falling line", [1.0, 2.0, 3.0, 4.0], [10.1, 7.9, 6.2, 3.8]),
        ]
    ]
    return {
        "model": "SymPy partial derivatives, worst case",
        "cases": out,
        "quotes": quotes,
        "lines": lines,
        "interceptSums": sums,
    }


def build_diffraction() -> dict[str, object]:
    """The landing page's four hero scenes (docs/content/landing-page-brief.md, decision 1) and
    three more geometries, from sin θ = -0.2 to 0.2 in steps of 0.005."""
    nm, um = 1e-9, 1e-6
    geometries = [
        {"name": "two slits (hero)", "count": 2, "width": 2 * um, "spacing": 11.25 * um},
        {"name": "one slit (hero)", "count": 1, "width": 6.5 * um, "spacing": 6.5 * um},
        {"name": "four slits (hero)", "count": 4, "width": 2 * um, "spacing": 5.625 * um},
        {"name": "three slits", "count": 3, "width": 1 * um, "spacing": 4 * um},
        {"name": "six close slits", "count": 6, "width": 3 * um, "spacing": 3.5 * um},
        {"name": "touching slits", "count": 2, "width": 2 * um, "spacing": 2 * um},
    ]
    points = [round(-0.2 + 0.005 * i, 3) for i in range(81)]
    cases = []
    for g in geometries:
        args = (g["count"], g["width"], g["spacing"], 500 * nm)
        cases.append(
            {
                **g,
                "wavelength": 500 * nm,
                "points": [
                    {
                        "sinTheta": s,
                        "intensity": intensity(*args, s),
                        "whichSlit": which_slit(*args, s),
                    }
                    for s in points
                ],
            }
        )
    return {
        "model": "Fraunhofer N-slit, SciPy quad over each opening, phasors added (or intensities)",
        "cases": cases,
    }


def build_slits_bench() -> dict[str, object]:
    """The laser and slits bench: its corners, and gratings too fine for the simple formula."""
    nm, mm = 1e-9, 1e-3
    fringes = []
    for lam in (400 * nm, 532 * nm, 650 * nm, 700 * nm):
        for dist in (0.4, 0.7, 0.85):
            for d in (0.1 * mm, 0.2 * mm, 0.3 * mm, mm / 100, mm / 300, mm / 600):
                for m in (1, 2):
                    for index in (1.0, 1.000277):
                        fringes.append(
                            {
                                "order": m,
                                "wavelength": lam,
                                "distance": dist,
                                "spacing": d,
                                "index": index,
                                "y": bright_fringe(m, lam, dist, d, index),
                            }
                        )
    screens = []
    for count, lam, d, dist in (
        (1, 650 * nm, 0.2 * mm, 0.7),
        (2, 650 * nm, 0.2 * mm, 0.7),
        (2, 400 * nm, 0.3 * mm, 0.4),
        (3, 532 * nm, 0.15 * mm, 0.6),
        (5, 700 * nm, 0.1 * mm, 0.85),
    ):
        places = [round(-15 + 0.5 * i, 1) for i in range(61)]
        screens.append(
            {
                "count": count,
                "width": 0.04 * mm,
                "spacing": d,
                "wavelength": lam,
                "distance": dist,
                "points": [
                    {
                        "y": y * mm,
                        "brightness": brightness(count, 0.04 * mm, d, lam, y * mm, dist),
                        "path": path_difference(y * mm, dist, d),
                    }
                    for y in places
                ],
            }
        )
    gratings = []
    for per_mm, lam, dist in (
        (100, 650 * nm, 0.6),
        (300, 532 * nm, 0.85),
        (300, 650 * nm, 0.4),
        (600, 405 * nm, 0.4),
        (600, 650 * nm, 0.5),
    ):
        d = mm / per_mm
        spots = [bright_fringe(m, lam, dist, d) for m in (0, 1, 2)]
        # Across each spot, and well away from any.
        places = [
            y + off * mm
            for y in spots
            if y is not None
            for off in (-1.5, -0.7, 0.0, 0.4, 1.0, 2.0, 7.0)
        ]
        gratings.append(
            {
                "spacing": d,
                "gap": d / 3,
                "wavelength": lam,
                "distance": dist,
                "beam": 1.5 * mm,
                "places": places,
                "brightness": grating_brightness(d, d / 3, lam, dist, 1.5 * mm, places),
            }
        )
    return {
        "model": "Paths measured point to point, and waves added over the openings (SciPy)",
        "fringes": fringes,
        "screens": screens,
        "gratings": gratings,
    }


def build_spring() -> dict[str, object]:
    """Loads and springs of the simulation, some heavier springs, and the motion after release."""
    cases = []
    for load in (0.05, 0.1, 0.2, 0.4):
        for stiffness in (15.0, 25.0, 40.0):
            for spring_mass in (0.0, 0.02, 0.2):
                cases.append(
                    {
                        "load": load,
                        "stiffness": stiffness,
                        "springMass": spring_mass,
                        "rate": spring.rate(load, stiffness, spring_mass),
                        "stretch": spring.stretch(load, stiffness, spring_mass, 9.80665),
                    }
                )
    times = [round(0.05 * i, 2) for i in range(101)]
    natural = spring.rate(0.1, 25.0, 0.02)
    joined = [
        {
            "load": load,
            "stiffness": stiffness,
            "springMass": 0.02,
            "join": join,
            "drag": drag,
            "pull": 0.03,
            **spring.chain(
                load,
                stiffness,
                0.02,
                join,
                drag,
                9.80665,
                0.03,
                [round(0.1 * i, 1) for i in range(16)],
            ),
        }
        for join in ("series", "parallel")
        for load, stiffness in ((0.05, 15.0), (0.1, 25.0), (0.4, 40.0))
        for drag in (0.0, 0.05, 0.4)
    ]
    return {
        "model": "A chain of 2,000 masses (SciPy eigenvalues), and the motion integrated (DOP853)",
        "g": 9.80665,
        "cases": cases,
        "joined": joined,
        "motion": {
            "load": 0.1,
            "stiffness": 25.0,
            "springMass": 0.02,
            "decay": 40.0,
            "pull": 0.03,
            "points": [
                {"t": t, "x": x, "v": v}
                for t, (x, v) in zip(times, spring.motion(natural, 40.0, 0.03, times), strict=True)
            ],
        },
    }


def build_projectile() -> dict[str, object]:
    """Both balls of the simulation across its angles, speeds and heights, with and without air."""
    cases = []
    for name, mass, diameter in (("steel", 0.0642, 0.025), ("light", 0.0027, 0.04)):
        for speed, height in ((2.0, 0.15), (4.0, 0.15), (5.0, 0.45), (20.0, 0.15)):
            for degrees in (0, 20, 45, 80):
                for air in (0.0, 1.204):
                    args = (mass, diameter, speed, math.radians(degrees), height, 9.80665, air)
                    cases.append(
                        {
                            "ball": name,
                            "mass": mass,
                            "diameter": diameter,
                            "speed": speed,
                            "angle": math.radians(degrees),
                            "height": height,
                            "air": air,
                            **projectile.flight(*args, [0.05, 0.1, 0.2, 0.4, 0.8]),
                        }
                    )
    steel, light, hangs = (0.0642, 0.025), (0.0027, 0.04), (0.02, 0.05)
    meetings = [
        {
            "ball": {"mass": ball[0], "diameter": ball[1]},
            "target": {"mass": hangs[0], "diameter": hangs[1]},
            "speed": speed,
            "angle": math.radians(degrees),
            "falls": falls,
            "g": g,
            "air": air,
            "met": projectile.meeting(
                ball, hangs, (speed, math.radians(degrees), 0.15), (1.2, 0.9), falls, g, air
            ),
        }
        for ball in (steel, light)
        for speed in (3.0, 5.0)
        for degrees in (32, 38, 44)
        for falls in (True, False)
        for g, air in ((9.80665, 1.204), (3.71, 0.0))
    ]
    return {
        "model": "Forces added up and solved with an adaptive method (SciPy DOP853)",
        "g": 9.80665,
        "cases": cases,
        "hung": {"x": 1.2, "y": 0.9, "height": 0.15},
        "meetings": meetings,
    }


def build_orbit() -> dict[str, object]:
    """Slow, round, stretched and escaping paths, light planets and heavy ones."""
    times = [0.05, 0.2, 0.5, 1.0, 2.0, 3.7]
    cases = []
    for star, planet in ((1.0, 3.003e-6), (0.5, 0.0), (2.0, 0.1)):
        for distance, speed in (
            (1.0, 15.0),
            (1.0, 29.8),
            (0.5, 50.0),
            (2.0, 21.0),
            (1.0, 42.0),
            (1.0, 42.13),
            (1.5, 60.0),
        ):
            cases.append(
                {
                    "star": star,
                    "planet": planet,
                    "distance": distance,
                    "speed": speed,
                    "points": orbit.path(star, planet, distance, speed, times),
                }
            )
    satellites = [
        {
            "distance": distance,
            "speed": speed,
            "off": off,
            **orbit.satellite(distance, speed, [0.2, 0.7, 1.5, 4.0, 11.0], off),
        }
        for distance, speed, off in (
            (6800.0, 7.66, None),  # the Space Station
            (26600.0, 3.87, None),  # a GPS satellite
            (42200.0, 3.07, None),  # over one place
            (20000.0, 4.0, None),
            (6800.0, 7.0, None),  # these three meet the ground
            (42200.0, 0.5, None),
            (20000.0, 2.0, None),
            (20000.0, 4.0, 0.5),  # gravity stops
            (6800.0, 7.66, 0.3),
            (42200.0, 0.1, 3.0),  # it stops on the way down: straight into the ground
        )
    ]
    return {
        "model": "Both bodies free, each pulling the other (SciPy DOP853)",
        "units": "suns, AU, years, km/s; the satellites in km, hours, km/s",
        "cases": cases,
        "satellites": satellites,
    }


def build_resonance_tube() -> dict[str, object]:
    """The school forks in a 1 m tube at four room temperatures and two bores; the loudness near
    and between resonances; and the air along the column at the first two resonances."""
    forks = [256, 288, 320, 341.3, 384, 426.7, 480, 512]
    temperatures = [0.0, 20.0, 28.0, 35.0]
    speed = [{"temperatureC": t, "speed": speed_of_sound(t)} for t in [-10.0, *temperatures, 50.0]]
    resonances = [
        {
            "length": 1.0,
            "radius": r,
            "temperatureC": t,
            "frequency": f,
            "lengths": resonance_lengths(1.0, r, t, f),
        }
        for t in (20.0, 30.0)
        for r in (0.0175, 0.0225)
        for f in forks
    ]
    loud = []
    for q in (25.0, 30.0, 35.0):
        for f in (256, 384, 512):
            for i in range(25):
                air = round(0.05 + 0.0375 * i, 4)
                loud.append(
                    {
                        "radius": 0.02,
                        "temperatureC": 28.0,
                        "q": q,
                        "frequency": f,
                        "airColumn": air,
                        "loudness": tube_loudness(0.02, 28.0, q, air, f),
                    }
                )
    standing = []
    phase = 2 * math.pi / 3
    for f, n in ((512, 1), (512, 2), (320, 1), (320, 2)):
        air = resonance_lengths(1.0, 0.02, 20.0, f)[n - 1]
        depths = [-0.012 + (air + 0.012) * j / 20 for j in range(21)]
        points = []
        for d in depths:
            disp, pres = air_at(0.02, 20.0, air, f, d)
            down, up = air_waves(0.02, 20.0, air, f, d, phase)
            points.append(
                {"depth": d, "displacement": disp, "pressure": pres, "down": down, "up": up}
            )
        standing.append(
            {
                "radius": 0.02,
                "temperatureC": 20.0,
                "frequency": f,
                "airColumn": air,
                "phase": phase,
                "points": points,
            }
        )
    return {
        "model": "adiabatic ideal gas; p'' = -k^2 p shot with DOP853 and brentq; 2x2 driven modes",
        "speed": speed,
        "resonances": resonances,
        "loudness": loud,
        "standingWave": standing,
        "open": [
            {
                "radius": 0.02,
                "temperatureC": t,
                "frequency": f,
                **open_tube(1.0, 0.02, t, f, share),
            }
            for t, f, share in ((20.0, 512, 0.0), (28.0, 384, 0.3), (35.0, 480, 1.0))
        ],
        "echoes": [
            {
                "radius": 0.02,
                "temperatureC": 28.0,
                "q": 30.0,
                "airColumn": air,
                "frequency": 512,
                "open": is_open,
                **echo_sum(0.02, 28.0, 30.0, air, 512, is_open),
            }
            for is_open in (False, True)
            for air in (0.1, 0.158, 0.25, 0.316, 0.5, 0.656)
        ],
    }


def build_sonometer() -> dict[str, object]:
    """Steel wires of 28 to 32 SWG on a school sonometer: loads of 0.5 to 4 kg over a pulley that
    loses 0.5 % of the load, vibrating lengths of 0.15 to 0.9 m, harmonics 1 to 4. Mode
    frequencies come from the string's eigenvalues, not from n v / 2l."""
    loss = 0.005
    wires = [
        {
            "swg": swg,
            "diameter": inches * sono.INCH,
            "density": sono.STEEL_DENSITY,
            "mu": sono.linear_density(inches * sono.INCH, sono.STEEL_DENSITY),
        }
        for swg, inches in sono.SWG_INCHES.items()
    ]
    setups = []
    for wire in wires[::2]:
        for load in (0.5, 1.0, 2.5, 4.0):
            for length in (0.15, 0.4, 0.9):
                t = sono.tension(load, sono.STANDARD_GRAVITY, loss)
                v = sono.wave_speed(t, wire["mu"])
                freqs = sono.string_eigenfrequencies(length, t, wire["mu"], 4)
                setups.append(
                    {
                        "swg": wire["swg"],
                        "mu": wire["mu"],
                        "load": load,
                        "g": sono.STANDARD_GRAVITY,
                        "pulleyLoss": loss,
                        "length": length,
                        "tension": t,
                        "speed": v,
                        "harmonics": [
                            {"n": n, "frequency": f, "wavelength": 2 * length / n}
                            for n, f in enumerate(freqs, start=1)
                        ],
                    }
                )
    responses = [
        {
            "drive": drive,
            "natural": 256.0,
            "q": q,
            "response": sono.driven_response(drive, 256.0, q),
            "phase": sono.driven_phase(drive, 256.0, q),
        }
        for q in (20.0, 170.0)
        for drive in (64.0, 200.0, 250.0, 255.0, 256.0, 257.0, 262.0, 320.0, 1024.0)
    ]
    # One driven wire: 30 SWG, 2.5 kg, 0.4 m, Q = 170, driven near its fundamental and second.
    v = sono.wave_speed(sono.tension(2.5, sono.STANDARD_GRAVITY, loss), wires[2]["mu"])
    driven = []
    for frequency in (sono.harmonic_frequency(1, 0.4, v) * 1.002, 400.0, 2 * v / 0.8):
        for x in (0.05, 0.1, 0.2, 0.31):
            for t in (0.0, 0.00073, 0.0021):
                driven.append(
                    {
                        "length": 0.4,
                        "speed": v,
                        "frequency": frequency,
                        "q": 170.0,
                        "x": x,
                        "t": t,
                        "drive": 1e-5,
                        "displacement": sono.driven_displacement(
                            0.4, v, frequency, 170.0, x, t, 1e-5
                        ),
                    }
                )
    modes = [
        {
            "n": n,
            "x": x,
            "t": t,
            "length": 0.6,
            "speed": 200.0,
            "amplitude": 0.002,
            "displacement": sono.mode_displacement(n, x, t, 0.6, 200.0, 0.002),
        }
        for n in (1, 2, 3)
        for x in (0.07, 0.15, 0.3, 0.52)
        for t in (0.0, 0.0004, 0.00125)
    ]
    riders = [
        {
            "length": length,
            "speed": v,
            "frequency": 256.0,
            "q": 170.0,
            "riderAt": s,
            "strength": a,
            "excitation": sono.rider_excitation(length, v, 256.0, 170.0, s, a),
        }
        for length in (v / 512 * 0.99, v / 512, v / 512 * 1.004, v / 256)
        for s in (0.5, 0.25, 0.1)
        for a in (1.0, 0.6)
    ]
    bands = []
    for frequency in (256.0, 384.0, 512.0):
        for q in (140.0, 200.0):
            for a in (1.0, 0.7, 0.4):
                for n in (1, 2):
                    band = sono.resonance_band(frequency, v, q, a, n)
                    bands.append(
                        {
                            "frequency": frequency,
                            "speed": v,
                            "q": q,
                            "strength": a,
                            "n": n,
                            "band": list(band) if band else None,
                        }
                    )
    travelling = [
        {
            "length": 0.4,
            "speed": v,
            "frequency": frequency,
            "q": 170.0,
            "x": x,
            "t": t,
            "drive": 1e-5,
            "waves": list(sono.driven_travelling_waves(0.4, v, frequency, 170.0, x, t, 1e-5)),
        }
        for frequency in (sono.harmonic_frequency(1, 0.4, v) * 1.002, 2 * v / 0.8)
        for x in (0.05, 0.2, 0.31)
        for t in (0.0, 0.00073)
    ]
    plucked = [
        {
            "length": 0.39,
            "speed": v,
            "q": q,
            "x": x,
            "t": t,
            "height": 0.002,
            "at": at,
            "modes": 12,
            "displacement": sono.plucked_displacement(0.39, v, q, x, t, 0.002, at, 12),
        }
        for q in (170.0, 20.0)
        for at in (0.5, 0.2)
        for x in (0.05, 0.13, 0.195)
        for t in (0.0, 0.0011, 0.0157)
    ]
    return {
        "model": "sonometer: string eigenvalues (SciPy), complex driven response, brentq bands",
        "units": {
            "diameter": "m",
            "density": "kg m^-3",
            "mu": "kg m^-1",
            "load": "kg",
            "length": "m",
            "tension": "N",
            "speed": "m s^-1",
            "frequency": "Hz",
            "phase": "rad",
        },
        "wires": wires,
        "setups": setups,
        "responses": responses,
        "driven": driven,
        "modes": modes,
        "riders": riders,
        "bands": bands,
        "travelling": travelling,
        "plucked": plucked,
        "mixtures": [
            {"at": at, "shares": sono.pluck_mixture(at)}
            for at in (0.5, 1 / 3, 0.25, 0.2, 0.125, 0.05)
        ],
    }


def write(name: str, data: dict[str, object]) -> None:
    out = FIXTURES / name
    out.parent.mkdir(exist_ok=True)
    out.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n"
    )
    print(f"wrote {out}")


if __name__ == "__main__":
    write("pendulum.json", build())
    write("fit.json", build_fit())
    write("sigfigs.json", build_sigfigs())
    write("circuits.json", build_circuits())
    write("balance.json", build_balance())
    write("collision.json", build_collision())
    write("doppler.json", build_doppler())
    write("ripple.json", build_ripple())
    write("gas.json", build_gas())
    write("glass.json", build_glass())
    write("lamp.json", build_lamp())
    write("board.json", build_board())
    write("electrostatics.json", build_electrostatics())
    write("capacitor.json", build_capacitor())
    write("wire-force.json", build_wire_force())
    write("induction.json", build_induction())
    write("ac-circuit.json", build_ac_circuit())
    write("floating.json", build_floating())
    write("heating-curve.json", build_heating_curve())
    write("photoelectric.json", build_photoelectric())
    write("decay.json", build_decay())
    write("electron-beam.json", build_electron_beam())
    write("hydrogen.json", build_hydrogen())
    write("trolley.json", build_trolley())
    write("pulled-trolley.json", build_pulled_trolley())
    write("lens.json", build_lens())
    write("lens-exact.json", build_lens_exact())
    write("lens-parallax.json", build_lens_parallax())
    write("mixtures.json", build_mixtures())
    write("calorimetry.json", build_calorimetry())
    write("student_t.json", build_student_t())
    write("outliers.json", build_outliers())
    write("review.json", build_review())
    write("model-check.json", build_model_check())
    write("uncertainty.json", build_uncertainty())
    write("diffraction.json", build_diffraction())
    write("slits-bench.json", build_slits_bench())
    write("orbit.json", build_orbit())
    write("projectile.json", build_projectile())
    write("spring.json", build_spring())
    write("resonance-tube.json", build_resonance_tube())
    write("helmholtz.json", build_helmholtz())
    write("sonometer.json", build_sonometer())
    write("model-limits.json", build_model_limits())
