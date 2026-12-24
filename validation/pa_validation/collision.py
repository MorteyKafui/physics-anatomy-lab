"""Two gliders on an air track, independent of packages/physics.

The TypeScript takes the bump to be over at once and works the speeds out from the momentum. Here
nothing is said about momentum: each glider has its own equation of motion, and the bumpers between
them are a stiff spring with a damper that push the two apart equally, or, for gliders that stick, a
damper that never lets go. The whole run is stepped through. SI units.
"""

import numpy as np
from scipy.integrate import solve_ivp

STIFF = 4.0e6


def _damping(e: float, reduced: float) -> float:
    """The damper that makes a spring give back a share e of the closing speed (half a swing)."""
    if e >= 1:
        return 0.0
    log = np.log(e)
    ratio = -log / np.sqrt(np.pi**2 + log**2)
    return float(2 * ratio * np.sqrt(STIFF * reduced))


def run(
    masses: tuple[float, float],
    places: tuple[float, float],
    speeds: tuple[float, float],
    length: float,
    give_back: float,
    drag: float,
    tilt: float,
    seconds: float,
    g: float = 9.80665,
) -> dict[str, object]:
    m1, m2 = masses
    reduced = m1 * m2 / (m1 + m2)
    stick = give_back == 0

    def free(_: float, y: np.ndarray) -> list[float]:
        return [y[2], y[3], g * tilt - drag * y[2] / m1, g * tilt - drag * y[3] / m2]

    def touching(_: float, y: np.ndarray) -> list[float]:
        squeeze = length - (y[1] - y[0])
        closing = y[2] - y[3]
        c = 40 * np.sqrt(STIFF * reduced) if stick else _damping(give_back, reduced)
        push = STIFF * squeeze + c * closing
        return [
            y[2],
            y[3],
            g * tilt - (drag * y[2] + push) / m1,
            g * tilt - (drag * y[3] - push) / m2,
        ]

    def meet(_: float, y: np.ndarray) -> float:
        return y[1] - y[0] - length

    meet.terminal, meet.direction = True, -1  # type: ignore[attr-defined]

    def leave(_: float, y: np.ndarray) -> float:
        return y[1] - y[0] - length

    leave.terminal, leave.direction = not stick, 1  # type: ignore[attr-defined]
    y0 = [places[0], places[1], speeds[0], speeds[1]]
    kw = {"rtol": 1e-10, "atol": 1e-12}
    first = solve_ivp(free, (0, seconds), y0, events=meet, max_step=0.02, **kw)
    if not len(first.t_events[0]):
        y = first.y[:, -1]
        return {"meets": None, "x": [float(y[0]), float(y[1])], "v": [float(y[2]), float(y[3])]}
    met = float(first.t[-1])
    second = solve_ivp(touching, (met, seconds), first.y[:, -1], events=leave, method="Radau", **kw)
    y = second.y[:, -1]
    if len(second.t_events[0]):
        y = solve_ivp(free, (second.t[-1], seconds), y, max_step=0.02, **kw).y[:, -1]
    return {"meets": met, "x": [float(y[0]), float(y[1])], "v": [float(y[2]), float(y[3])]}
