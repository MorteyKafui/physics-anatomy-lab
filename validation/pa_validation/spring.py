"""A load on a spring with a mass of its own, independent of packages/physics.

The TypeScript solves the standing wave's equation. Here the spring is a chain: many small masses
joined by short stiff springs, with the load on the end. Its slowest natural frequency is an
eigenvalue, its stretch is added up link by link, and the damped motion is integrated step by step.
"""

import math

import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import eigh_tridiagonal


def rate(load: float, stiffness: float, spring_mass: float, links: int = 2000) -> float:
    """Radians a second of the slowest way the chain can bounce."""
    if spring_mass == 0:
        return math.sqrt(stiffness / load)
    each = spring_mass / links
    # Each link's mass is shared between its two ends; the top end is held.
    masses = np.full(links, each)
    masses[-1] = each / 2 + load
    link = stiffness * links
    pull = np.full(links, 2 * link)
    pull[-1] = link
    diagonal = pull / masses
    beside = -link / np.sqrt(masses[:-1] * masses[1:])
    values = eigh_tridiagonal(diagonal, beside, eigvals_only=True, select="i", select_range=(0, 0))
    return float(math.sqrt(values[0]))


def stretch(
    load: float, stiffness: float, spring_mass: float, g: float, links: int = 2000
) -> float:
    """Each link carries the load and the spring below it."""
    each = spring_mass / links
    below = load + each * (np.arange(links) + 0.5)
    return float(np.sum(below * g / (stiffness * links)))


def motion(
    natural: float, decay: float, pull: float, times: list[float]
) -> list[tuple[float, float]]:
    """x and v at each time, from x'' = -natural² x - (2 / decay) x', let go at -pull."""
    slow = 0.0 if math.isinf(decay) else 1 / decay
    out = solve_ivp(
        lambda _t, y: [y[1], -(natural**2) * y[0] - 2 * slow * y[1]],
        (0.0, max(times)),
        [-pull, 0.0],
        t_eval=times,
        method="DOP853",
        rtol=1e-12,
        atol=1e-14,
    )
    return [(float(x), float(v)) for x, v in zip(out.y[0], out.y[1], strict=True)]
