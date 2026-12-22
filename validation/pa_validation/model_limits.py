"""Where the simple formulas break: independent models for the corrections in packages/physics.

Each is built a different way from the TypeScript, so agreement means something:

stretch      the Kirchhoff-Carrier string's one mode, q'' = -w^2 q (1 + kappa q^2), integrated
             numerically (SciPy DOP853) to its first zero; the TypeScript uses the exact
             elliptic-integral period through the AGM.
stiffness    the lowest eigenvalue of mu w^2 y = -T y'' + E I y'''' on a pinned-pinned wire, by
             finite differences (SciPy banded eigensolver); the TypeScript uses sqrt(1 + B).
wall         the low-reduced-frequency model of sound in a narrow tube (Tijdeman 1975, after
             Zwikker and Kosten), with complex Bessel functions; the TypeScript uses Kirchhoff's
             wide-tube limit, so the two agree to O(1/s) with s the shear wave number.
neck         the flask's neck as a chain of air slugs joined by air springs, loaded by the bulb
             (SciPy tridiagonal eigensolver); the TypeScript solves k L' tan(k L') = A L' / V.
"""

import math
from dataclasses import dataclass

import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import eig_banded, eigh_tridiagonal
from scipy.special import jv

GAMMA = 1.4
R = 8.314462618
M_AIR = 0.0289647
PRANDTL = 0.71
ATMOSPHERE = 101325.0


def speed_of_sound(t_c: float) -> float:
    return math.sqrt(GAMMA * R * (t_c + 273.15) / M_AIR)


def viscosity(t_c: float) -> float:
    """Sutherland's law for air."""
    t = t_c + 273.15
    return 1.716e-5 * (t / 273.15) ** 1.5 * (273.15 + 110.4) / (t + 110.4)


def density(t_c: float) -> float:
    return ATMOSPHERE * M_AIR / (R * (t_c + 273.15))


@dataclass(frozen=True)
class Wire:
    diameter: float
    young: float = 200e9

    @property
    def area(self) -> float:
        return math.pi * self.diameter**2 / 4

    @property
    def inertia(self) -> float:
        return math.pi * self.diameter**4 / 64


def stretch_factor(
    wire: Wire, tension: float, length: float, amplitude: float, n: int = 1
) -> float:
    """f / f_n for a swing of `amplitude` in mode n, from the ODE's first quarter period."""
    k = n * math.pi / length
    kappa = wire.young * wire.area * k * k / (4 * tension)
    w = 1.0  # time in units of 1/w_n: the ratio does not depend on it

    def rhs(_t, y):
        q, v = y
        return [v, -w * w * q * (1 + kappa * q * q)]

    def zero(_t, y):
        return y[0]

    zero.terminal = True
    zero.direction = -1
    sol = solve_ivp(
        rhs, (0, 10), [amplitude, 0.0], method="DOP853", rtol=1e-13, atol=1e-18, events=zero
    )
    quarter = sol.t_events[0][0]
    return (2 * math.pi / w) / (4 * quarter)


def stiffness_factor(
    wire: Wire, tension: float, length: float, n: int = 1, points: int = 800
) -> float:
    """Ratio of the stiff wire's n-th frequency to the flexible wire's, both by finite
    differences on the same grid (pinned ends: y = y'' = 0), so most of the grid error cancels.

    The error falls as the grid step squared down to about 1e-6 near 800 points; a much finer
    grid is worse, because the fourth difference loses its digits to rounding."""
    h = length / (points + 1)
    ei = wire.young * wire.inertia

    def lowest(stiff: float) -> float:
        # Banded (upper) form of T D2 + EI D4 for y_1..y_N, with the ghost points of pinned ends.
        main = np.full(points, 2 * tension / h**2 + 6 * stiff / h**4)
        main[0] -= stiff / h**4
        main[-1] -= stiff / h**4
        off1 = np.full(points - 1, -tension / h**2 - 4 * stiff / h**4)
        off2 = np.full(points - 2, stiff / h**4)
        band = np.zeros((3, points))
        band[2] = main
        band[1, 1:] = off1
        band[0, 2:] = off2
        vals = eig_banded(band, eigvals_only=True, select="i", select_range=(n - 1, n - 1))
        return math.sqrt(vals[0])

    return lowest(ei) / lowest(0.0)


def wall_slowing(radius: float, frequency: float, t_c: float) -> float:
    """1 - c_tube / c from the low-reduced-frequency model with complex Bessel functions."""
    omega = 2 * math.pi * frequency
    s = radius * math.sqrt(density(t_c) * omega / viscosity(t_c))
    z = (1j) ** 1.5 * s
    zs = (1j) ** 1.5 * math.sqrt(PRANDTL) * s
    n = 1 / (1 + (GAMMA - 1) / GAMMA * jv(2, zs) / jv(0, zs))
    big_gamma = np.sqrt(jv(0, z) / jv(2, z)) * np.sqrt(GAMMA / n)
    return 1 - 1 / abs(big_gamma.imag)


@dataclass(frozen=True)
class Flask:
    bulb_volume: float
    neck_radius: float
    neck_length: float
    end_correction: float = 1.46


def neck_pipe_frequency(flask: Flask, water: float, t_c: float, cells: int = 1000) -> float:
    """The lowest note of a chain of air slugs in the neck (length L' = L + e r), the first
    joined to the bulb's air and the last open to the room (no spring)."""
    c = speed_of_sound(t_c)
    rho = density(t_c)
    area = math.pi * flask.neck_radius**2
    length = flask.neck_length + flask.end_correction * flask.neck_radius
    v = flask.bulb_volume - water
    dx = length / cells
    mass = rho * area * dx
    k_air = rho * c * c * area / dx
    k_bulb = rho * c * c * area * area / (v + area * dx / 2)
    # Stiffness matrix over the slug displacements, slug 0 at the bulb, the last at the mouth.
    main = np.full(cells, 2 * k_air)
    main[0] = k_bulb + k_air
    main[-1] = k_air
    off = np.full(cells - 1, -k_air)
    vals = eigh_tridiagonal(
        main / mass, off / mass, eigvals_only=True, select="i", select_range=(0, 0)
    )
    return math.sqrt(vals[0]) / (2 * math.pi)


def build_fixture() -> dict[str, object]:
    wires = {"steel-28": 0.0148 * 0.0254, "steel-30": 0.0124 * 0.0254, "steel-32": 0.0108 * 0.0254}
    stretch = []
    for wid, d in wires.items():
        for tension in (5.0, 24.394041875, 40.0):
            for length in (0.2, 0.39, 0.8):
                for a in (0.0002, 0.001, 0.003, 0.006):
                    for n in (1, 2):
                        f = stretch_factor(Wire(d), tension, length, a, n)
                        stretch.append(
                            {
                                "wire": wid,
                                "tension": tension,
                                "length": length,
                                "amplitude": a,
                                "n": n,
                                "factor": f,
                            }
                        )
    stiff = []
    for wid, d in wires.items():
        for tension in (5.0, 24.394041875):
            for length in (0.1, 0.39):
                for n in (1, 3):
                    stiff.append(
                        {
                            "wire": wid,
                            "tension": tension,
                            "length": length,
                            "n": n,
                            "factor": stiffness_factor(Wire(d), tension, length, n),
                        }
                    )
    wall = []
    for radius in (0.005, 0.01, 0.02, 0.04):
        for f in (256.0, 512.0):
            for t in (10.0, 28.0):
                wall.append(
                    {
                        "radius": radius,
                        "frequency": f,
                        "temperatureC": t,
                        "slowing": wall_slowing(radius, f, t),
                    }
                )
    neck = []
    for radius in (0.003, 0.006, 0.012, 0.02):
        for length in (0.02, 0.075, 0.15):
            for water in (0.0, 150e-6, 400e-6):
                fl = Flask(550e-6, radius, length)
                neck.append(
                    {
                        "bulbVolume": 550e-6,
                        "neckRadius": radius,
                        "neckLength": length,
                        "water": water,
                        "temperatureC": 28.0,
                        "frequency": neck_pipe_frequency(fl, water, 28.0),
                    }
                )
    return {
        "model": "model limits: Duffing ODE (DOP853), banded FD eigenvalues, LRF Bessel tube, "
        "slug-chain neck",
        "stretch": stretch,
        "stiffness": stiff,
        "wall": wall,
        "neck": neck,
    }
