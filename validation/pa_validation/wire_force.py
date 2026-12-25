"""The force on a wire between two block magnets, independent of packages/physics.

The TypeScript adds the exact fields of sheets of magnetic charge. Here each magnet is what it is
to Ampere: a current round its sides, of density remanence / mu_0. The Biot-Savart law is summed
over those sides, and the force along the wire, both by Gauss quadrature. SI units.
"""

import numpy as np

N = 48


def field(m: dict[str, float], points: np.ndarray) -> np.ndarray:
    """B at points (n, 3): x along the pole faces, y across the gap from north to south, z up."""
    t, w = np.polynomial.legendre.leggauss(N)
    a, b = m["length"] / 2, m["height"] / 2
    out = np.zeros_like(points)
    for side in (-1, 1):
        middle = side * (m["gap"] + m["depth"]) / 2
        y = middle + t * m["depth"] / 2
        # Magnetised along +y; the current density K = M x n goes round the y axis.
        for normal, half, other in (
            ((1, 0, 0), a, b),
            ((-1, 0, 0), a, b),
            ((0, 0, 1), b, a),
            ((0, 0, -1), b, a),
        ):
            n = np.array(normal, dtype=float)
            k = np.cross([0, 1, 0], n)
            s = t * other
            yy, ss = np.meshgrid(y, s, indexing="ij")
            weight = np.outer(w * m["depth"] / 2, w * other)
            place = np.zeros((N, N, 3))
            place[..., 1] = yy
            if normal[0]:
                place[..., 0] = normal[0] * half
                place[..., 2] = ss
            else:
                place[..., 2] = normal[2] * half
                place[..., 0] = ss
            for i, p in enumerate(points):
                d = p - place
                r3 = np.sum(d * d, axis=-1) ** 1.5
                out[i] += np.sum(np.cross(k, d) * (weight / r3)[..., None], axis=(0, 1))
    return out * m["remanence"] / (4 * np.pi)


def force(m: dict[str, float], wire: float, current: float, angle: float) -> float:
    t, w = np.polynomial.legendre.leggauss(40)
    way = np.array([np.sin(angle), np.cos(angle), 0.0])
    s = t * wire / 2
    b = field(m, s[:, None] * way)
    return float(current * np.sum(w * wire / 2 * np.cross(way, b)[:, 2]))
