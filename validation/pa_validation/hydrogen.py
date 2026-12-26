"""Hydrogen's levels, independent of packages/physics.

The TypeScript uses the formula. Here the radial Schrödinger equation is solved on a grid, with the
nucleus moving, and the energies come out of it as eigenvalues.
"""

import numpy as np
from scipy.constants import c, h, physical_constants
from scipy.linalg import eigh_tridiagonal

HARTREE = physical_constants["Hartree energy in eV"][0]
EV = physical_constants["electron volt"][0]


def level(n: int, nucleus: float) -> float:
    """eV of level n, from its state that goes round most, which has no nodes."""
    share = nucleus / (nucleus + 1)
    spin = n - 1
    energies = []
    for points in (6000, 12000):
        far = n * n * 6 + 40 * n
        r = np.linspace(0, far, points + 2)[1:-1]
        step = r[1] - r[0]
        # -u''/(2 mu) + (l(l+1)/(2 mu r^2) - 1/r) u = E u, in atomic units.
        main = 1 / (share * step**2) + spin * (spin + 1) / (2 * share * r**2) - 1 / r
        side = np.full(points - 1, -1 / (2 * share * step**2))
        found = eigh_tridiagonal(main, side, select="i", select_range=(0, 0), eigvals_only=True)
        energies.append(float(found[0]))
    # The error of the grid goes as the step squared, so two of them give nearly the whole answer.
    return (4 * energies[1] - energies[0]) / 3 * HARTREE


def line(upper: int, lower: int, nucleus: float) -> float:
    """m, in a vacuum."""
    return float(h * c / ((level(upper, nucleus) - level(lower, nucleus)) * EV))
