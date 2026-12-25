"""Ice heated until it has boiled away, independent of packages/physics.

The TypeScript has a closed form for each stage. Here one quantity is followed all the way, the heat
in the water, and its temperature is read off that; the ODE solver knows nothing of stages.
"""

import numpy as np
from scipy.integrate import solve_ivp

ICE, WATER, FUSION, VAPORISATION = 2100.0, 4180.0, 3.34e5, 2.257e6


def temperature(heat: float) -> float:
    """°C of a kilogram with so many J in it, counted from ice at 0 °C."""
    if heat < 0:
        return heat / ICE
    if heat < FUSION:
        return 0.0
    if heat < FUSION + 100 * WATER:
        return (heat - FUSION) / WATER
    return 100.0


def heat_after(
    mass: float, start: float, power: float, loss: float, room: float, times: list[float]
) -> list[dict[str, float]]:
    top = FUSION + 100 * WATER + VAPORISATION

    def rate(_: float, y: np.ndarray) -> list[float]:
        if y[0] >= top:
            return [0.0, 0.0]
        lost = loss * (temperature(y[0]) - room)
        return [(power - lost) / mass, lost]

    out = solve_ivp(
        rate,
        (0, max(times)),
        [start * ICE, 0.0],
        t_eval=times,
        max_step=max(times) / 4000,
        rtol=1e-9,
        atol=1e-6,
    )
    return [
        {
            "temperature": temperature(h),
            "melted": float(np.clip(h / FUSION, 0, 1)),
            "boiled": float(np.clip((h - FUSION - 100 * WATER) / VAPORISATION, 0, 1)),
            "lost": float(q),
        }
        for h, q in zip(out.y[0], out.y[1], strict=True)
    ]
