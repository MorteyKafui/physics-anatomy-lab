"""A metre rule on a knife edge with loads hung from it, independent of packages/physics.

The TypeScript adds up moments. Here there are none: the rule is a row of small pieces of wood, each
with a height, and it comes to rest where all the weights together lie lowest. Its motion comes from
its energy, with the slope of the height found by differences. SI units.
"""

import numpy as np
from scipy.integrate import solve_ivp
from scipy.optimize import minimize_scalar

Load = tuple[float, float, float]
PIECES = 4000


def _pieces(
    rule: float, length: float, middle: float, below: float, loads: list[Load]
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Every piece's mass, and where it is from the knife edge with the rule level."""
    along = middle + length * ((np.arange(PIECES) + 0.5) / PIECES - 0.5)
    m = np.concatenate([np.full(PIECES, rule / PIECES), [q[0] for q in loads]])
    x = np.concatenate([along, [q[1] for q in loads]])
    h = np.concatenate([np.full(PIECES, below), [q[2] for q in loads]])
    return m, x, h


def run(
    rule: float,
    length: float,
    middle: float,
    below: float,
    loads: list[Load],
    damping: float,
    seconds: float,
    g: float = 9.80665,
) -> dict[str, float]:
    """The tilt it rests at, right end down, and its tilt some seconds after it is let go level."""
    m, x, h = _pieces(rule, length, middle, below, loads)

    def energy(tilt: float) -> float:
        return float(np.sum(m * g * -(x * np.sin(tilt) + h * np.cos(tilt))))

    rest = minimize_scalar(energy, bounds=(-1.57, 1.57), method="bounded", options={"xatol": 1e-9})
    # Twice the energy of its motion at 1 rad/s.
    inertia = float(np.sum(m * (x**2 + h**2)))
    step = 1e-5

    def moves(_: float, y: np.ndarray) -> list[float]:
        push = -(energy(y[0] + step) - energy(y[0] - step)) / (2 * step)
        return [y[1], (push - damping * y[1]) / inertia]

    out = solve_ivp(moves, (0, seconds), [0.0, 0.0], rtol=1e-9, atol=1e-10)
    return {"rest": float(rest.x), "angle": float(out.y[0, -1]), "rate": float(out.y[1, -1])}
