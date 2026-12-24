"""A trolley on a ramp, independent of packages/physics.

The TypeScript writes down one steady acceleration for each way it moves. Here the wheels are
separate bodies: the body's and the wheels' equations are solved together for the grip between wheel
and ramp, and the motion is stepped through with events where it turns or reaches a stop. SI units.
"""

import numpy as np
from scipy.integrate import solve_ivp


def _acceleration(
    mass: float,
    wheels: float,
    rubbing: float,
    slope: float,
    g: float,
    way: float,
    radius: float = 0.02,
) -> float:
    """Unknowns: acceleration, turning rate's rise, and the ramp's grip on the wheels."""
    weight = mass * g * np.sin(slope)
    rub = -way * rubbing * mass * g * np.cos(slope)
    inertia = 0.5 * wheels * radius**2
    # m a = weight + rub - grip;  I alpha = grip r;  a = alpha r (it rolls and does not slip).
    a = np.array([[mass, 0, 1], [0, inertia, -radius], [1, -radius, 0]])
    if wheels == 0:
        return float((weight + rub) / mass)
    return float(np.linalg.solve(a, np.array([weight + rub, 0, 0]))[0])


def run(
    mass: float,
    wheels: float,
    rubbing: float,
    holding: float,
    slope: float,
    start: float,
    push: float,
    top: float,
    bottom: float,
    g: float = 9.80665,
) -> dict[str, object]:
    # Short steps: a long one can pass a stop and come back without either end seeing it.
    def leg(x: float, v: float, t0: float, way: float) -> tuple[float, float, float, str]:
        a = _acceleration(mass, wheels, rubbing, slope, g, way)

        def stop(_: float, y: np.ndarray) -> float:
            return y[1] if way < 0 else 1.0

        def end(_: float, y: np.ndarray) -> float:
            return (y[0] - top) if way < 0 else (bottom - y[0])

        stop.terminal, end.terminal = True, True  # type: ignore[attr-defined]
        out = solve_ivp(
            lambda _, y: [y[1], a],
            (0, 500),
            [x, v],
            events=[stop, end],
            rtol=1e-11,
            atol=1e-13,
            max_step=0.05,
        )
        how = "turned" if len(out.t_events[0]) else "end"
        return float(out.y[0, -1]), float(out.y[1, -1]), t0 + float(out.t[-1]), how

    x, v, t = start, -push, 0.0
    speed = 0.0
    if push > 0:
        x, v, t, how = leg(x, v, t, -1.0)
        if how == "end":
            return {"ends": t, "how": "top", "x": x, "speed": abs(v)}
    if np.tan(slope) <= holding:
        return {"ends": t, "how": "stopped", "x": x, "speed": 0.0}
    x, speed, t, _ = leg(x, 0.0, t, 1.0)
    return {"ends": t, "how": "bottom", "x": x, "speed": speed}


def forces(
    mass: float,
    wheels: float,
    rubbing: float,
    slope: float,
    way: str,
    g: float = 9.80665,
    radius: float = 0.02,
) -> dict[str, float]:
    """The ramp's push, what rubs, and its grip on the wheels, solved together with the motion.

    Everything is a vector on the page (x to the right, y up) and the ramp falls to the right. The
    unknowns are the push, the friction, the grip, and the acceleration.
    """
    down = np.array([np.cos(slope), -np.sin(slope)])
    out = np.array([np.sin(slope), np.cos(slope)])
    weight = np.array([0.0, -mass * g])
    # Newton's second law on the page (two rows), what friction is, and the wheels' turning.
    rows = np.zeros((4, 4))
    rows[0:2, 0], rows[0:2, 1], rows[0:2, 2] = out, down, down
    rows[0:2, 3] = -mass * down
    right = np.array([-weight[0], -weight[1], 0.0, 0.0])
    if way == "still":
        # Nothing moves: friction is whatever is needed, and the wheels do not turn.
        rows[2, 3], rows[3, 2] = 1, 1
    else:
        rows[2, 1], rows[2, 0] = 1, -(1 if way == "up" else -1) * rubbing
        # Its grip, times the radius, turns them: grip r = -(1/2 w r^2)(a / r).
        rows[3, 2], rows[3, 3] = radius, 0.5 * wheels * radius**2 / radius
    normal, friction, grip, acceleration = np.linalg.solve(rows, right)
    return {
        "normal": float(normal),
        "friction": float(friction),
        "grip": float(grip),
        "acceleration": float(acceleration),
    }
