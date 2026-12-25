"""The photoelectric effect, independent of packages/physics.

The TypeScript asks if an electron has the energy to climb a barrier. Here each one is flown across
the tube against the field, and the current is added up over the spread of energies.
"""

import numpy as np
from scipy.constants import c, e, h, m_e
from scipy.integrate import quad

ACROSS = 0.04
YIELD = 2e-3


def photon(wavelength: float) -> float:
    return h * c / (wavelength * 1e-9) / e


def arrives(energy: float, climb: float) -> bool:
    """Whether an electron with so many eV crosses, stepped through time."""
    speed = np.sqrt(2 * energy * e / m_e)
    slow = climb * e / ACROSS / m_e
    # x = vt - at^2/2 reaches the far side if it does so before it turns round.
    if slow <= 0:
        return True
    return bool(speed * (speed / slow) - slow * (speed / slow) ** 2 / 2 >= ACROSS)


def current(wavelength: float, power: float, plate: float, collector: float, volts: float) -> float:
    energy = photon(wavelength)
    most = energy - plate
    if most <= 0 or power <= 0:
        return 0.0
    climb = collector - plate - volts
    # The least energy that arrives, by halving.
    low, high = 0.0, most
    if arrives(1e-12, climb):
        high = 0.0
    elif not arrives(most, climb):
        return 0.0
    else:
        for _ in range(60):
            middle = (low + high) / 2
            if arrives(middle, climb):
                high = middle
            else:
                low = middle
    whole = quad(lambda x: x * (most - x), 0, most)[0]
    over = quad(lambda x: x * (most - x), high, most)[0]
    each_second = power / (energy * e) * YIELD * (most / energy) ** 2
    return float(e * each_second * over / whole)


def stops_at(wavelength: float, plate: float, collector: float) -> float:
    """Where the current goes to nothing, found by looking for it."""
    low, high = -20.0, 20.0
    for _ in range(60):
        middle = (low + high) / 2
        if arrives(photon(wavelength) - plate, collector - plate - middle):
            high = middle
        else:
            low = middle
    return high
