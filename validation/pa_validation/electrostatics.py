"""Charged spheres and plates, independent of packages/physics.

The TypeScript uses images for the spheres and strips of even charge for the plates. Here each
sphere's charge is a sum of multipoles, fitted by least squares until every sphere is at one
potential; and each plate's charge is a Chebyshev series over the square root that is exact at a
sharp edge. Lengths in units of the first length given; charges in units of k = 1 until the end.
"""

from functools import cache

import numpy as np
from scipy.constants import epsilon_0
from scipy.special import lpmv

K = 1 / (4 * np.pi * epsilon_0)
ORDER = 18


def _modes() -> list[tuple[int, int]]:
    """Those even in z: the spheres stand on one plane."""
    return [(n, m) for n in range(1, ORDER + 1) for m in range(-n, n + 1) if (n + m) % 2 == 0]


@cache
def _most(n: int, m: int) -> float:
    return float(np.max(np.abs(lpmv(m, n, np.linspace(-1, 1, 201)))))


def _basis(points: np.ndarray, centre: np.ndarray, radius: float) -> np.ndarray:
    """Each multipole's potential at some points, 1 or so at the sphere's own surface."""
    d = points - centre
    r = np.linalg.norm(d, axis=1)
    phi = np.arctan2(d[:, 1], d[:, 0])
    out = []
    for n, m in _modes():
        p = lpmv(abs(m), n, d[:, 2] / r)
        p = p / _most(n, abs(m))
        turn = np.cos(m * phi) if m >= 0 else np.sin(-m * phi)
        out.append((radius / r) ** (n + 1) * p * turn)
    return np.array(out).T


class Spheres:
    def __init__(self, spheres: list[tuple[float, float, float]], radius: float) -> None:
        self.centres = [np.array([x, y, 0.0]) for x, y, _ in spheres]
        self.q = [q for _, _, q in spheres]
        self.radius = radius
        # Fibonacci points over the upper half of a sphere.
        k = np.arange(700) + 0.5
        z = k / 700
        turn = np.pi * (1 + 5**0.5) * k
        ring = np.sqrt(1 - z * z)
        unit = np.stack([ring * np.cos(turn), ring * np.sin(turn), z], axis=1)
        many, modes = len(spheres), len(_modes())
        rows, right = [], []
        for i, c in enumerate(self.centres):
            points = c + radius * unit
            own = np.zeros((len(points), many))
            own[:, i] = -1
            rows.append(np.hstack([*(_basis(points, o, radius) for o in self.centres), own]))
            right.append(-self._centres(points))
        a, b = np.vstack(rows), np.concatenate(right)
        fit = np.linalg.lstsq(a, b, rcond=None)[0]
        self.off = float(np.max(np.abs(a @ fit - b)))
        self.shape = fit[: many * modes].reshape(many, modes)

    def _centres(self, points: np.ndarray) -> np.ndarray:
        return sum(
            q / np.linalg.norm(points - c, axis=1)
            for q, c in zip(self.q, self.centres, strict=True)
        )

    def volts(self, points: np.ndarray) -> np.ndarray:
        return self._centres(points) + sum(
            _basis(points, c, self.radius) @ s
            for c, s in zip(self.centres, self.shape, strict=True)
        )

    def at(self, x: float, y: float) -> tuple[float, float, float]:
        h = 1e-3 * self.radius
        steps = [(0, 0), (1, 0), (-1, 0), (2, 0), (-2, 0), (0, 1), (0, -1), (0, 2), (0, -2)]
        v = self.volts(np.array([[x + i * h, y + j * h, 0.0] for i, j in steps]))

        def slope(one: float, less: float, two: float, less2: float) -> float:
            return -(8 * (one - less) - (two - less2)) / (12 * h)

        return slope(*v[1:5]), slope(*v[5:9]), float(v[0])

    def force_on(self, which: int) -> tuple[float, float]:
        """The pull of the field on the charge at the surface: E²/8π outward over the sphere."""
        z, w = np.polynomial.legendre.leggauss(20)
        phi = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        zz, pp = np.meshgrid(z, phi, indexing="ij")
        ring = np.sqrt(1 - zz**2)
        unit = np.stack([ring * np.cos(pp), ring * np.sin(pp), zz], axis=-1).reshape(-1, 3)
        h = 1e-3 * self.radius
        c = self.centres[which]
        v = [self.volts(c + (self.radius + i * h) * unit) for i in range(5)]
        out = -(-25 * v[0] + 48 * v[1] - 36 * v[2] + 16 * v[3] - 3 * v[4]) / (12 * h)
        weight = np.repeat(w, 40) * (2 * np.pi / 40) * self.radius**2
        push = (out**2 / (8 * np.pi) * weight) @ unit
        return float(push[0]), float(push[1])


def plates(
    width: float, gap: float, volts: float, points: list[tuple[float, float]]
) -> list[tuple[float, float, float]]:
    """(Ex, Ey, V) at each point between or round two long plates at +V/2 (left) and -V/2."""
    n = 40
    half = width / 2
    k = np.arange(n)
    t = np.cos(np.pi * (k + 0.5) / n)  # where the plate is asked for one potential
    many = 400
    s = np.cos(np.pi * (np.arange(many) + 0.5) / many)  # Gauss-Chebyshev points
    shape = np.cos(np.outer(np.arccos(s), 2 * k))
    own = np.cos(np.outer(np.arccos(t), 2 * k)) * np.where(k == 0, 1.0, 1 / np.maximum(2 * k, 1))
    own[:, 0] = np.log(2) - np.log(half)
    far = -0.5 * np.log((half * (t[:, None] - s[None, :])) ** 2 + gap**2) @ shape / many
    # A potential of -ln r for each unit, over the pi that every Chebyshev integral carries.
    a = np.linalg.lstsq(own - far, np.full(n, volts / 2), rcond=None)[0]
    charge = shape @ a / many
    out = []
    for x, y in points:
        ex = ey = v = 0.0
        for sign, dx in ((1, x + gap / 2), (-1, x - gap / 2)):
            dy = y - half * s
            r2 = dx * dx + dy * dy
            ex += sign * float(np.sum(charge * dx / r2))
            ey += sign * float(np.sum(charge * dy / r2))
            v += sign * float(np.sum(-0.5 * np.log(r2) * charge))
        out.append((ex, ey, v))
    return out
