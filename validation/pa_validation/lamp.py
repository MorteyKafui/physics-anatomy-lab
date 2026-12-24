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
    volts0: float, amps0: float, t0: float, emf: float, internal: float, lamps: int, join: str
) -> dict[str, object]:
    """Equal lamps on one battery: the volts across each, and the battery's current.

    "then" is the first lamp followed by the other two side by side; "beside" is the first two in a
    row, side by side with the third.
    """

    def amps(v: float) -> float:
        return _current(volts0, amps0, t0, v)

    def across(i: float) -> float:
        """The volts that drive a current through one lamp."""
        return float(brentq(lambda v: amps(v) - i, 0, 10 * volts0, xtol=1e-14, rtol=1e-15))

    # One unknown, the volts across the last lamp, gives the rest: (volts of each, current).
    def built(v: float) -> tuple[list[float], float]:
        if join == "parallel":
            return [v] * lamps, lamps * amps(v)
        if join == "then":
            return [across(2 * amps(v)), v, v], 2 * amps(v)
        if join == "beside":
            return [v / 2, v / 2, v], amps(v / 2) + amps(v)
        return [v] * lamps, amps(v)

    def left(v: float) -> float:
        each, main = built(v)
        along = each[0] if join == "parallel" else each[2] if join == "beside" else 0.0
        if join == "then":
            along = each[0] + each[1]
        if join == "series":
            along = sum(each)
        return emf - internal * main - along

    # Up to the whole emf across it, short of what would ask lamp 1 for more than it can be given.
    top = emf / lamps if join == "series" else emf / 2 if join == "then" else emf
    v = float(brentq(left, 1e-12, top, xtol=1e-14, rtol=1e-15))
    each, main = built(v)
    return {"volts": each, "main": main}


def visible(t: float, t0: float) -> float:
    def seen(temp: float) -> float:
        def at(um: float) -> float:
            lam = um * 1e-6
            eye = np.exp(-285.4 * (um - 0.559) ** 2)
            return float(eye * 1e-30 / lam**5 / np.expm1(h * c / (lam * k * temp)))

        return quad(at, 0.38, 0.78, epsrel=1e-11, epsabs=0)[0]

    return seen(t) / seen(t0)
