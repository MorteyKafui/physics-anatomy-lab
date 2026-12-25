"""Floating and sinking, independent of packages/physics.

The TypeScript uses Archimedes' rule and the closed form of the dent round a pin. Here the liquid's
pressure is added up over the block's faces and the pin's wet side, a floating block is found by
where the forces balance, and the dent's shape is integrated from far away.
"""

import numpy as np
from scipy.integrate import quad, solve_ivp
from scipy.optimize import brentq, minimize_scalar


def hung(
    area: float, height: float, density: float, liquid: float, down: float, g: float
) -> dict[str, float]:
    weight = density * area * height * g

    def push(depth: float) -> float:
        bottom = liquid * g * depth * area
        top = liquid * g * max(0.0, depth - height) * area
        return bottom - top

    depth = down
    if push(down) > weight:
        depth = brentq(lambda d: push(d) - weight, 0, down, xtol=1e-14)
    return {
        "depth": depth,
        "weight": weight,
        "upthrust": push(depth),
        "pull": weight - push(depth),
    }


def dent_depth(slope: float, tension: float, liquid: float, g: float) -> float:
    """How far below the level the surface is where it slopes so much, by its curvature."""
    if slope <= 0:
        return 0.0
    ell = np.sqrt(tension / (liquid * g))

    # Along the surface from far off: slope' = depth / ell^2, depth' = sin(slope).
    def shape(_: float, y: np.ndarray) -> list[float]:
        return [y[1] / ell**2, np.sin(y[0])]

    def there(_: float, y: np.ndarray) -> float:
        return y[0] - slope

    there.terminal = True
    start = 1e-7
    out = solve_ivp(
        shape, (0, 60 * ell), [start, start * ell], events=there, rtol=1e-11, atol=1e-15
    )
    return float(out.y_events[0][0][1])


def pin_held(radius: float, contact: float, tension: float, liquid: float, g: float) -> float:
    def held(wet: float) -> float:
        slope = contact + wet - np.pi
        edge = dent_depth(slope, tension, liquid, g)

        # Pressure on the wet side: its depth is the edge's and what the pin adds below that.
        def lift(a: float) -> float:
            deep = edge + radius * (np.cos(a) - np.cos(wet))
            return 2 * liquid * g * deep * np.cos(a) * radius

        return 2 * tension * np.sin(slope) + quad(lift, 0, wet)[0]

    low, high = max(0.0, np.pi - contact), min(np.pi, 1.5 * np.pi - contact)
    tries = np.linspace(low + 1e-6, high, 40)
    best = tries[int(np.argmax([held(w) for w in tries]))]
    step = (high - low) / 39
    out = minimize_scalar(
        lambda w: -held(w),
        bounds=(max(low + 1e-6, best - step), min(high, best + step)),
        method="bounded",
        options={"xatol": 1e-9},
    )
    return float(max(-out.fun, held(high)))
