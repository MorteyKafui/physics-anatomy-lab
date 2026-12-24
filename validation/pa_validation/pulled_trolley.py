"""A trolley pulled by a hanging mass, independent of packages/physics.

The TypeScript treats the two as one body and writes its journey down. Here each has an equation of
its own, with the thread's pull and the track's grip on the wheels as unknowns, and the motion is
stepped through, with events where the mass lands and where the trolley stops. SI units.
"""

import numpy as np
from scipy.integrate import solve_ivp


def solve(
    mass: float,
    wheels: float,
    rubbing: float,
    hanging: float,
    g: float,
    radius: float = 0.02,
) -> dict[str, float]:
    """Unknowns: acceleration, the thread's pull, the wheels' turning, and the track's grip."""
    inertia = 0.5 * wheels * radius**2
    rows = np.array(
        [
            # Trolley: M a = T - rub - grip.  Hanging mass: m a = m g - T.
            [mass, -1.0, 0.0, 1.0],
            [hanging, 1.0, 0.0, 0.0],
            # Wheels: I alpha = grip r, and they roll: a = alpha r.
            [0.0, 0.0, inertia, -radius],
            [1.0, 0.0, -radius, 0.0],
        ]
    )
    a, tension, _, grip = np.linalg.solve(rows, [-rubbing * mass * g, hanging * g, 0.0, 0.0])
    return {"acceleration": float(a), "tension": float(tension), "grip": float(grip)}


def run(
    mass: float,
    wheels: float,
    rubbing: float,
    holding: float,
    hanging: float,
    start: float,
    landing: float,
    bottom: float,
    g: float = 9.80665,
) -> dict[str, float | str]:
    if hanging * g <= holding * mass * g:
        return {"how": "stopped", "lands": 0.0, "fastest": 0.0, "ends": 0.0, "x": start}
    pulled = solve(mass, wheels, rubbing, hanging, g)["acceleration"]
    alone = solve(mass, wheels, rubbing, 0.0, g)["acceleration"]

    def lands(_: float, y: np.ndarray) -> float:
        return float(landing - y[0])

    def stops(_: float, y: np.ndarray) -> float:
        return float(y[1])

    def end(_: float, y: np.ndarray) -> float:
        return float(bottom - y[0])

    for event in (lands, stops, end):
        event.terminal = True  # type: ignore[attr-defined]
    stops.direction = -1  # type: ignore[attr-defined]
    exact = {"rtol": 1e-10, "atol": 1e-12, "max_step": 0.01}
    fall = solve_ivp(lambda _, y: [y[1], pulled], (0, 60), [start, 0.0], events=lands, **exact)
    x, v = fall.y[:, -1]
    coast = solve_ivp(lambda _, y: [y[1], alone], (0, 60), [x, v], events=[stops, end], **exact)
    return {
        "how": "stopped" if len(coast.t_events[0]) else "bottom",
        "lands": float(fall.t[-1]),
        "fastest": float(v),
        "ends": float(fall.t[-1] + coast.t[-1]),
        "x": float(coast.y[0, -1]),
    }
