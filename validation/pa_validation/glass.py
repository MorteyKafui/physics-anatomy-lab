"""Light through glass, independent of packages/physics.

The TypeScript uses Snell's law and Fresnel's formulas. Here a path is the one that takes the least
time between two points (Fermat), found by minimising it, and the reflected share comes from
matching the electric and magnetic fields on the two sides of the surface. Angles in degrees.
"""

import numpy as np
from scipy.optimize import brentq, minimize_scalar


def index(coefficients: list[tuple[float, float]], nm: float) -> float:
    lam = nm / 1000
    return float(np.sqrt(1 + sum(b / (1 - c / lam**2) for b, c in coefficients)))


def bent(n1: float, n2: float, angle: float) -> float:
    """The angle after a flat surface: the least-time path from a point above to one below it."""

    def exit_angle(across: float) -> tuple[float, float]:
        def time(x: float) -> float:
            return n1 * np.hypot(x, 1.0) + n2 * np.hypot(across - x, 1.0)

        x = minimize_scalar(time, bounds=(0, across), method="bounded", options={"xatol": 1e-12}).x
        return float(np.arctan(x)), float(np.arctan(across - x))

    want = np.radians(angle)
    across = brentq(lambda a: exit_angle(a)[0] - want, 1e-6, 1e4, xtol=1e-13, rtol=1e-14)
    return float(np.degrees(exit_angle(across)[1]))


def shift(n: float, thickness: float, angle: float) -> float:
    """Sideways move by a parallel block: the straight line's distance from the ray that leaves."""
    r = np.radians(bent(1, n, angle))
    i = np.radians(angle)
    out = np.array([thickness * np.tan(r), -thickness])
    along = np.array([np.sin(i), -np.cos(i)])
    return float(abs(out[0] * along[1] - out[1] * along[0]))


def deviation(n: float, apex: float, angle: float) -> float:
    """By a prism: each face bends the ray, and the two bends add up."""
    first = bent(1, n, angle)
    second = apex - first
    out = (
        brentq(lambda o: bent(1, n, o) - second, 1e-3, 89.9) if second > 0 else -bent(n, 1, -second)
    )
    return float((angle - first) + (out - second))


def reflected(n1: float, n2: float, angle: float) -> float:
    """From continuity of the fields along the surface, for each polarisation, then the average."""
    i = np.radians(angle)
    r = np.arcsin(n1 * np.sin(i) / n2)
    # Unknowns: reflected and transmitted amplitudes for an arriving amplitude of 1.
    s = np.linalg.solve(
        np.array([[-1, 1], [n1 * np.cos(i), n2 * np.cos(r)]]), np.array([1, n1 * np.cos(i)])
    )
    p = np.linalg.solve(np.array([[np.cos(i), np.cos(r)], [-n1, n2]]), np.array([np.cos(i), n1]))
    return float((s[0] ** 2 + p[0] ** 2) / 2)


def seen_depth(n: float, real: float, angle: float) -> float:
    """Where two eyes' lines meet, carried back into the glass from either side of a mark.

    Each line runs from its least-time path's place on the face, the way the light leaves it.
    """
    r = np.radians(bent(1, n, angle))
    i = np.radians(angle)
    places = [np.array([side * real * np.tan(r), 0.0]) for side in (-1, 1)]
    ways = [np.array([side * np.sin(i), np.cos(i)]) for side in (-1, 1)]
    # places[0] + a ways[0] = places[1] + b ways[1]
    a, _ = np.linalg.solve(np.column_stack([ways[0], -ways[1]]), places[1] - places[0])
    return float(-(places[0] + a * ways[0])[1])


def through_dish(
    n: float, radius: float, at: tuple[float, float], way: tuple[float, float]
) -> tuple[float, float]:
    """The way a ray goes on after a thin round wall, from a liquid of index n out into air."""
    from_, along = np.array(at), np.array(way)
    b = float(from_ @ along)
    out = from_ + along * (-b + np.sqrt(b * b - from_ @ from_ + radius**2))
    normal = out / radius
    tangent = np.array([-normal[1], normal[0]])
    # The wave keeps its spacing along the wall, whichever side it is on.
    kept = n * float(along @ tangent)
    on = kept * tangent + np.sqrt(1 - kept**2) * normal
    return float(on[0]), float(on[1])
