"""A magnet and a coil, independent of packages/physics.

The TypeScript uses Maxwell's elliptic integrals for coaxial rings. Here the magnet's vector
potential is added up round each ring of its surface current by angle, with no elliptic integral;
the coil's inductance from filaments spread over its bundle; and the current by an ODE solver.
"""

import numpy as np
from scipy.constants import mu_0
from scipy.integrate import solve_ivp


def _ring_flux(a: float, b: np.ndarray, z: np.ndarray, n: int = 4000) -> np.ndarray:
    """Flux through rings (b, z) of 1 A in a ring of radius a at z = 0, by the potential A."""
    phi = (np.arange(n) + 0.5) * 2 * np.pi / n
    b, z = np.broadcast_arrays(np.atleast_1d(b).astype(float), np.atleast_1d(z).astype(float))
    far = np.sqrt(a**2 + b[:, None] ** 2 - 2 * a * b[:, None] * np.cos(phi) + z[:, None] ** 2)
    potential = mu_0 * a / (4 * np.pi) * np.sum(np.cos(phi) / far, axis=1) * 2 * np.pi / n
    return 2 * np.pi * b * potential


def bar_flux(radius: float, length: float, remanence: float, b: float, z: float) -> float:
    # Enough points that a ring close to a long magnet is not missed between them.
    n = max(60, int(20 * length / b))
    t, w = np.polynomial.legendre.leggauss(n)
    along = z + t * length / 2
    each = _ring_flux(radius, np.full(n, b), along)
    return float(remanence / mu_0 * length / 2 * np.sum(w * each))


def coil_inductance(turns: int, b: float, side: float, across: int = 14) -> float:
    """Filaments over a square bundle; each one's own part from a round wire of its share of it."""
    step = side / across
    at = (np.arange(across) + 0.5) * step - side / 2
    r, z = (v.ravel() for v in np.meshgrid(b + at, at, indexing="ij"))
    total = 0.0
    for i in range(len(r)):
        others = np.arange(len(r)) != i
        total += float(np.sum(_ring_flux(r[i], r[others], z[others] - z[i], 3000)))
        # A square of current is a ring of its own geometric mean distance, 0.4470 of its side.
        total += mu_0 * r[i] * (np.log(8 * r[i] / (0.44705 * step)) - 2)
    return turns**2 * total / len(r) ** 2


def pushed_current(
    magnet: dict[str, float],
    coil: dict[str, float],
    speed: float,
    start: float,
    times: list[float],
) -> list[float]:
    """The current as the magnet goes from `start` at a steady speed."""
    h = 1e-4

    def emf(t: float) -> float:
        z = start + speed * t
        args = (magnet["radius"], magnet["length"], magnet["remanence"], coil["radius"])
        slope = (bar_flux(*args, z + h) - bar_flux(*args, z - h)) / (2 * h)
        return -coil["turns"] * slope * speed

    grid = np.linspace(0, max(times), 400)
    known = np.array([emf(t) for t in grid])

    def rate(t: float, i: np.ndarray) -> list[float]:
        return [(np.interp(t, grid, known) - coil["ohms"] * i[0]) / coil["henries"]]

    out = solve_ivp(
        rate,
        (0, max(times)),
        [0],
        t_eval=times,
        method="LSODA",
        rtol=1e-9,
        atol=1e-14,
        max_step=1e-3,
    )
    return [float(v) for v in out.y[0]]
