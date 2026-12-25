"""An alternating supply on a resistor, a coil and a capacitor, independent of packages/physics.

The TypeScript uses the settled answer. Here the circuit's own equations are stepped through time
from rest, exactly for its linear system, until the start has died away; a sine is then fitted to
what is left.
"""

import numpy as np
from scipy.linalg import expm


def settled(
    volts: float,
    hertz: float,
    ohms: float,
    henries: float | None,
    coil_ohms: float,
    farads: float | None,
) -> dict[str, float]:
    """The current's size and its lag behind V sin wt, and the size of the capacitor's p.d."""
    w = 2 * np.pi * hertz
    total = ohms + coil_ohms
    # The supply is two more states, sin wt and cos wt, so one matrix steps everything.
    if henries is None:
        # i = (V sin wt - q/C) / R
        a = np.array(
            [
                [0.0 if farads is None else -1 / (total * farads), volts / total, 0],
                [0, 0, w],
                [0, -w, 0],
            ]
        )
        slowest = 0.0 if farads is None else total * farads
    else:
        a = np.array(
            [
                [0, 1, 0, 0],
                [
                    0 if farads is None else -1 / (henries * farads),
                    -total / henries,
                    volts / henries,
                    0,
                ],
                [0, 0, 0, w],
                [0, 0, -w, 0],
            ]
        )
        rates = np.linalg.eigvals(a[:2, :2]).real
        slowest = 1 / min(abs(r) for r in rates if abs(r) > 1e-9)
    per_cycle = 400
    step = expm(a / (hertz * per_cycle))
    cycles = int(np.ceil(30 * slowest * hertz)) + 1
    state = np.zeros(len(a))
    state[-1] = 1
    state = np.linalg.matrix_power(step, cycles * per_cycle) @ state
    # The supply's own two states are known exactly after whole cycles.
    state[-2:] = (0, 1)
    current, charge = [], []
    for _ in range(per_cycle):
        charge.append(state[0])
        current.append(a[0] @ state)
        state = step @ state
    turn = 2 * np.pi * np.arange(per_cycle) / per_cycle
    sin, cos = (2 * np.mean(np.array(current) * f(turn)) for f in (np.sin, np.cos))
    q = np.array(charge)
    q = q - q.mean() if farads is None else q
    size = 2 * np.hypot(np.mean(q * np.sin(turn)), np.mean(q * np.cos(turn)))
    return {
        "current": float(np.hypot(sin, cos)),
        "phase": float(-np.arctan2(cos, sin)),
        "capacitorVolts": 0.0 if farads is None else float(size / farads),
    }
