"""Slits on an optical bench, independent of packages/physics.

The TypeScript has the bright fringes in closed form, D tan(asin(m lambda / n d)). Here each is
found as a root: the place on the screen where the distances from two real points, the middles of
neighbouring slits, differ by m wavelengths. The brightness adds waves over those openings
(diffraction.py). The far-field formula and the point-to-point distances agree to about (d / D)**2,
under one part in a million on this bench.
"""

import math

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
