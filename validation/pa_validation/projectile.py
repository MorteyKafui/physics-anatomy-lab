"""A ball launched into the air, independent of packages/physics.

The TypeScript steps the equation of motion itself. Here the forces are added up as forces, with the
air's inertia moved to the other side, and SciPy's adaptive solver finds the landing as an event.
"""

import math

from scipy.integrate import solve_ivp


def flight(
    mass: float,
    diameter: float,
    speed: float,
    angle: float,
    height: float,
    g: float,
    air: float,
    times: list[float] | None = None,
) -> dict[str, object]:
    radius = diameter / 2
    pushed = air * 4 / 3 * math.pi * radius**3
    area = math.pi * radius**2

    def move(_t: float, s: list[float]) -> list[float]:
        _, _, vx, vy = s
        fast = math.hypot(vx, vy)
        drag = 0.5 * air * 0.47 * area * fast**2
        along, up = (vx / fast, vy / fast) if fast else (0.0, 0.0)
        force_x = -drag * along
        force_y = -mass * g + pushed * g - drag * up
        inertia = mass + pushed / 2
        return [vx, vy, force_x / inertia, force_y / inertia]

    def ground(_t: float, s: list[float]) -> float:
        return s[1]

    ground.terminal = True  # type: ignore[attr-defined]
    ground.direction = -1  # type: ignore[attr-defined]
    out = solve_ivp(
        move,
        (0.0, 100.0),
        [0.0, height, speed * math.cos(angle), speed * math.sin(angle)],
        events=ground,
        dense_output=True,
        method="DOP853",
        rtol=1e-12,
        atol=1e-13,
    )
    landing = float(out.t_events[0][0])
    where = out.y_events[0][0]
    points = [
        {"t": t, "x": float(p[0]), "y": float(p[1]), "vx": float(p[2]), "vy": float(p[3])}
        for t in (times or [])
        if t < landing
        for p in [out.sol(t)]
    ]
    return {
        "time": landing,
        "range": float(where[0]),
        "vx": float(where[2]),
        "vy": float(where[3]),
        "points": points,
    }
