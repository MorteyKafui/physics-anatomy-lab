"""A capacitor of two round plates, and one charging, independent of packages/physics.

The TypeScript solves Love's integral equation for the plates, and charges with exponentials.
Here each plate is cut into rings of charge, finer toward the edge, whose potentials are elliptic
integrals, and all are asked for one potential; and the charging is integrated in steps.
"""

import numpy as np
from scipy.constants import epsilon_0
from scipy.integrate import solve_ivp
from scipy.special import ellipkm1

RINGS = 60


def _ring(r: np.ndarray, s: np.ndarray, z: float) -> np.ndarray:
    """Potential times 4 pi epsilon_0 at (r, z) of unit charge density on a ring of radius s."""
    far = (r + s) ** 2 + z * z
    near = ((r - s) ** 2 + z * z) / far
    return 4 * s * ellipkm1(near) / np.sqrt(far)


def disc_capacitance(radius: float, gap: float) -> float:
    # Edges closer together toward the rim; one density in each ring but for the rim's square root.
    edge = np.sin(np.pi / 2 * np.arange(RINGS + 1) / RINGS)
    middle = np.sin(np.pi / 2 * (np.arange(RINGS) + 0.5) / RINGS)
    x, w = np.polynomial.legendre.leggauss(16)
    x, w = (x + 1) / 2, w / 2
    # Each ring in two parts that meet at its middle, crowded where its own potential is sharp.
    a = np.zeros((RINGS, RINGS))
    for j in range(RINGS):
        for end in (edge[j], edge[j + 1]):
            s = middle[j] + (end - middle[j]) * x**3
            ds = np.abs(end - middle[j]) * 3 * x**2 * w
            weight = ds / np.sqrt(1 - s**2)
            for sign, z in ((1, 0.0), (-1, gap / radius)):
                a[:, j] += sign * (_ring(middle[:, None], s[None, :], z) @ weight)
    # Half a volt on one plate and minus half on the other.
    shape = np.linalg.solve(a, np.full(RINGS, 0.5))
    # The integral of s / sqrt(1 - s^2) over each ring is exact.
    root = np.sqrt(1 - edge**2)
    charge = 2 * np.pi * np.sum(shape * (root[:-1] - root[1:]))
    return float(4 * np.pi * epsilon_0 * radius * charge)


def charging(emf: float, ohms: float, farads: float, start: float, t: float) -> dict[str, float]:
    def rate(_: float, y: np.ndarray) -> list[float]:
        i = (emf - y[0] / farads) / ohms
        return [i, i * i * ohms]

    out = solve_ivp(rate, (0, t), [farads * start, 0], method="DOP853", rtol=1e-12, atol=1e-18)
    q, heat = float(out.y[0, -1]), float(out.y[1, -1])
    volts = q / farads
    return {"volts": volts, "current": (emf - volts) / ohms, "charge": q, "heat": heat}
