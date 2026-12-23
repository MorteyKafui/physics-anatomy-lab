"""Filament lamps, independent of packages/physics.

The TypeScript balances power by bisection and iterates a network solver. Here the filament's
temperature is found as the end of its own warming (a stiff differential equation run to rest),
the circuit from one unknown (the loop's current, or the rails' volts) by root-finding, and the
light by adaptive quadrature of Planck's law. Volts, amperes, ohms, kelvin.
"""

import numpy as np
from scipy.constants import c, h, k
from scipy.integrate import quad, solve_ivp
from scipy.optimize import brentq

ROOM = 293.0

# Resistivity of tungsten, micro-ohm cm: hypertextbook.com/facts/2004/DeannaStewart.shtml, table 1.
# Measured again at 2000 K and above, within about 1%: J. Res. NBS 75A, 283 (PMC6715981).
TUNGSTEN = {300: 5.65, 600: 13.23, 1000: 24.93, 1400: 37.19, 1800: 50.05, 2200: 63.48, 2600: 77.49}


def resistance(volts0: float, amps0: float, t0: float, t: float) -> float:
    return volts0 / amps0 * float(np.exp(1.2 * np.log(t / t0)))


def settle(volts0: float, amps0: float, t0: float, volts: float) -> float:
    """The temperature it warms to from cold, with time in units that make the rate of order one."""
    p0 = volts0 * amps0

    def rate(_: float, y: np.ndarray) -> list[float]:
        t = y[0]
        gain = volts * volts / resistance(volts0, amps0, t0, t)
        loss = p0 * (t**4 - ROOM**4) / (t0**4 - ROOM**4)
        return [(gain - loss) / p0 * t0]

    out = solve_ivp(rate, (0, 1e7), [ROOM], method="LSODA", rtol=1e-11, atol=1e-9)
    return float(out.y[0, -1])


def _current(volts0: float, amps0: float, t0: float, volts: float) -> float:
    p0 = volts0 * amps0

    def surplus(t: float) -> float:
        return volts * volts / resistance(volts0, amps0, t0, t) - p0 * (t**4 - ROOM**4) / (
            t0**4 - ROOM**4
        )

    t = brentq(surplus, ROOM, 3 * t0, xtol=1e-12, rtol=1e-15) if volts > 0 else ROOM
    return volts / resistance(volts0, amps0, t0, t)


def circuit(
    volts0: float, amps0: float, t0: float, emf: float, internal: float, lamps: int, parallel: bool
) -> dict[str, float]:
    """Equal lamps on one battery: the volts across each, and the battery's current."""
    share = 1 if parallel else lamps
    paths = lamps if parallel else 1

    def left(v: float) -> float:
        return emf - internal * paths * _current(volts0, amps0, t0, v) - share * v

    v = brentq(left, 0, emf / share, xtol=1e-14, rtol=1e-15)
    return {"volts": float(v), "main": paths * _current(volts0, amps0, t0, v)}


def visible(t: float, t0: float) -> float:
    def seen(temp: float) -> float:
        def at(um: float) -> float:
            lam = um * 1e-6
            eye = np.exp(-285.4 * (um - 0.559) ** 2)
            return float(eye * 1e-30 / lam**5 / np.expm1(h * c / (lam * k * temp)))

        return quad(at, 0.38, 0.78, epsrel=1e-11, epsabs=0)[0]

    return seen(t) / seen(t0)
