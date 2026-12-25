"""An electron beam in electric and magnetic fields, independent of packages/physics.

The TypeScript steps momentum with a fixed step. Here the speed comes from the energy by gamma, and
the path from an adaptive solver for position and velocity, with the relativistic acceleration.
"""

import numpy as np
from scipy.constants import c, e, m_e
from scipy.integrate import solve_ivp


def speed(volts: float) -> float:
    gamma = 1 + e * volts / (m_e * c**2)
    return float(c * np.sqrt(1 - 1 / gamma**2))


def path_end(
    volts: float, electric: float, magnetic: float, long: float, half: float
) -> dict[str, float | bool]:
    """Where the beam leaves the fields or meets a plate."""

    def rate(_: float, s: np.ndarray) -> list[float]:
        v = s[2:]
        gamma = 1 / np.sqrt(1 - v @ v / c**2)
        force = e * np.array([magnetic * v[1], electric - magnetic * v[0]])
        a = (force - (force @ v) * v / c**2) / (gamma * m_e)
        return [v[0], v[1], a[0], a[1]]

    def out(_: float, s: np.ndarray) -> float:
        return s[0] - long

    def plate(_: float, s: np.ndarray) -> float:
        return abs(s[1]) - half

    out.terminal = plate.terminal = True
    v = speed(volts)
    run = solve_ivp(
        rate,
        (0, 6 * long / v),
        [0, 0, v, 0],
        events=[out, plate],
        rtol=1e-11,
        atol=[1e-13, 1e-13, 1e-3, 1e-3],
        max_step=long / v / 100,
    )
    return {
        "x": float(run.y[0, -1]),
        "y": float(run.y[1, -1]),
        "stopped": len(run.t_events[0]) == 0,
    }


def coil_field(turns: int, radius: float, current: float) -> float:
    """Between two coils a radius apart, by adding up each one's field on the axis."""
    phi = np.linspace(0, 2 * np.pi, 2000, endpoint=False)
    far = np.hypot(radius, radius / 2)
    each = 1e-7 * turns * current * radius * radius / far**3 * 2 * np.pi
    return float(2 * each * np.mean(np.ones_like(phi)))
