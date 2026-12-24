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


def chain(
    load: float,
    stiffness: float,
    spring_mass: float,
    join: str,
    drag: float,
    g: float,
    pull: float,
    times: list[float],
    links: int = 60,
) -> dict[str, object]:
    """Two springs link by link, let go from rest, every mass and link followed.

    Side by side, each link of one stands beside a link of the other. End to end, the second
    spring's links follow the first's. The motion is a sum over every way the chain can move, with
    the drag on the load alone, so nothing here assumes one slowest way or a single stiffness.
    """
    if join == "series":
        each = np.full(2 * links, spring_mass / links)
        link = np.full(2 * links, stiffness * links)
    else:
        each = np.full(links, 2 * spring_mass / links)
        link = np.full(links, 2 * stiffness * links)
    n = len(each)
    masses = np.append((each[:-1] + each[1:]) / 2, each[-1] / 2 + load)
    # The force across each link at rest: everything below it, with half of the link itself.
    below = np.cumsum(masses[::-1])[::-1] * g
    hang = below / link
    stretch_at = np.cumsum(hang)
    pulls = np.zeros((n, n))
    for i in range(n):
        pulls[i, i] += link[i]
        if i + 1 < n:
            pulls[i, i] += link[i + 1]
            pulls[i, i + 1] = pulls[i + 1, i] = -link[i + 1]
    # Held at the load, the coils settle: the chain in balance with only the load's place given.
    start = np.zeros(n)
    start[-1] = -pull
    start[:-1] = np.linalg.solve(pulls[:-1, :-1], -pulls[:-1, -1] * -pull)
    inverse = 1 / masses
    system = np.zeros((2 * n, 2 * n))
    system[:n, n:] = np.eye(n)
    system[n:, :n] = -inverse[:, None] * pulls
    system[-1, -1] = -drag / masses[-1]
    values, ways = np.linalg.eig(system)
    parts = np.linalg.solve(ways, np.append(start, np.zeros(n)))
    points = []
    first = None
    for time in times:
        now = np.real(ways @ (parts * np.exp(values * time)))
        x, v = now[:n], now[n:]
        # Each link's own stretch, downward: at rest, less what the ends have risen.
        longer = hang - np.diff(np.append(0.0, x))
        moving = float(0.5 * np.sum(masses * v**2))
        spring = float(0.5 * np.sum(link * longer**2))
        height = float(g * np.sum(masses * (x - start)))
        first = moving + spring + height if first is None else first
        points.append(
            {
                "t": time,
                "x": float(x[-1]),
                "middle": float(x[n // 2 - 1]),
                "v": float(v[-1]),
                "moving": moving,
                "spring": spring,
                "height": height,
                "heat": first - moving - spring - height,
            }
        )
    return {
        "stretch": float(stretch_at[-1]),
        "half": float(stretch_at[n // 2 - 1]),
        "points": points,
    }
