"""Slits on an optical bench, independent of packages/physics.

The TypeScript has the bright fringes in closed form, D tan(asin(m lambda / n d)). Here each is
found as a root: the place on the screen where the distances from two real points, the middles of
neighbouring slits, differ by m wavelengths. The brightness adds waves over those openings
(diffraction.py). The far-field formula and the point-to-point distances agree to about (d / D)**2,
under one part in a million on this bench.
"""

import math

import numpy as np
from scipy.optimize import brentq

from pa_validation.diffraction import intensity


def path_difference(y: float, distance: float, spacing: float) -> float:
    """The two distances, measured from the slits' own places, and taken away."""
    far = math.hypot(distance, y + spacing / 2)
    near = math.hypot(distance, y - spacing / 2)
    # far - near loses digits when they are close: use the difference of their squares.
    return 2 * y * spacing / (far + near)


def bright_fringe(
    order: int, wavelength: float, distance: float, spacing: float, index: float = 1.0
) -> float | None:
    """Where the paths differ by `order` wavelengths of the light in the medium."""
    target = order * wavelength / index
    if target >= spacing:
        return None
    if order == 0:
        return 0.0
    top = distance
    while path_difference(top, distance, spacing) < target:
        top *= 2
        if top > 1e6 * distance:
            return None
    return float(
        brentq(
            lambda y: path_difference(y, distance, spacing) - target,
            0.0,
            top,
            xtol=1e-15,
            rtol=1e-14,
        )
    )


def brightness(
    count: int, width: float, spacing: float, wavelength: float, y: float, distance: float
) -> float:
    return intensity(count, width, spacing, wavelength, math.sin(math.atan2(y, distance)))


def grating_brightness(
    spacing: float,
    gap: float,
    wavelength: float,
    distance: float,
    beam: float,
    places: list[float],
) -> list[float]:
    """Brightness on the screen, as a share of the middle's, with nothing said about orders.

    Every gap the beam lights is cut into points, and a wave from each is added up at the place on
    the screen, over the true distance to it (Rayleigh and Sommerfeld's sum, in two dimensions). The
    spots come out by themselves.
    """
    nodes, weights = np.polynomial.legendre.leggauss(6)
    lines = np.arange(-math.ceil(3 * beam / spacing), math.ceil(3 * beam / spacing) + 1)
    middles = lines * spacing
    x = (middles[:, None] + nodes[None, :] * gap / 2).ravel()
    lit = (np.exp(-((middles / beam) ** 2))[:, None] * weights[None, :]).ravel()

    def light(y: float) -> float:
        r = np.hypot(distance, y - x)
        waves = lit * distance / r**1.5 * np.exp(2j * np.pi * (r - distance) / wavelength)
        return float(abs(waves.sum()) ** 2)

    middle = light(0.0)
    return [light(y) / middle for y in places]
