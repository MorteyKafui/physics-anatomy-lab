"""The thin lens by paraxial ray-transfer matrices, independent of packages/physics.

The TypeScript uses the lens formula directly. Here a ray travels u to the lens, is bent by it,
and travels v further; the image plane is where the system matrix's B element is zero (every ray
from one object point meets at one image point). Distances are positive when real, as in the
WASSCE convention; a virtual image comes out with negative v, and a diverging lens has a negative f.
"""

import numpy as np


def _travel(d: float) -> np.ndarray:
    return np.array([[1.0, d], [0.0, 1.0]])


def _lens(f: float) -> np.ndarray:
    return np.array([[1.0, 0.0], [-1.0 / f, 1.0]])


def _system(u: float, v: float, f: float) -> np.ndarray:
    return _travel(v) @ _lens(f) @ _travel(u)


def image(u: float, f: float) -> dict[str, float]:
    """Image distance and magnification (image size over object size, positive when inverted)."""
    # B is affine in v, so two evaluations fix it exactly.
    b0 = _system(u, 0.0, f)[0, 1]
    b1 = _system(u, 1.0, f)[0, 1]
    v = -b0 / (b1 - b0)
    a = _system(u, v, f)[0, 0]  # ray height at the image over height at the object
    return {"imageDistance": float(v), "magnification": float(-a)}


def on_screen(y: float, h: float, u: float, f: float, s: float) -> float:
    """Where a ray from height y, through the lens at height h, lands on a screen at s."""
    start = np.array([y, (h - y) / u])
    return float((_system(u, s, f) @ start)[0])


def power(f_metres: float) -> float:
    """Dioptres: how much slope the lens takes from a level ray, for each metre off the axis."""
    return float(-(_lens(f_metres) @ np.array([1.0, 0.0]))[1])


def leaves_level(y: float, u: float, f: float) -> float:
    """The height at which the ray from height y that leaves level crosses the lens."""
    # The slope it leaves with is affine in the slope it starts with, so two tries fix it.
    out = [(_lens(f) @ _travel(u) @ np.array([y, k]))[1] for k in (0.0, 1.0)]
    k = -out[0] / (out[1] - out[0])
    return float((_travel(u) @ np.array([y, k]))[0])
