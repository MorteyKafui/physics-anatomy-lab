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


def meeting(
    ball: tuple[float, float],
    target: tuple[float, float],
    launch: tuple[float, float, float],
    hung: tuple[float, float],
    falls: bool,
    g: float,
    air: float,
) -> dict[str, float] | None:
    """When a ball first touches a round target hung at (x, y), which may drop as the ball leaves.

    Both are followed together, each pushed by its own forces, and the touch is an event: where the
    distance between them is the sum of their radii. Balls are (mass, diameter); None if they miss.
    """
    speed, angle, height = launch

    def pushed_along(mass: float, diameter: float, vx: float, vy: float) -> tuple[float, float]:
        radius = diameter / 2
        moved = air * 4 / 3 * math.pi * radius**3
        drag = 0.5 * air * 0.47 * math.pi * radius**2 * math.hypot(vx, vy)
        inertia = mass + moved / 2
        return -drag * vx / inertia, ((moved - mass) * g - drag * vy) / inertia

    def move(_t: float, s: list[float]) -> list[float]:
        ax, ay = pushed_along(*ball, s[2], s[3])
        down = pushed_along(*target, 0.0, s[5])[1] if falls else 0.0
        return [s[2], s[3], ax, ay, s[5], down]

    def touch(_t: float, s: list[float]) -> float:
        return math.hypot(s[0] - hung[0], s[1] - s[4]) - (ball[1] + target[1]) / 2

    def ground(_t: float, s: list[float]) -> float:
        return s[1]

    touch.terminal = ground.terminal = True  # type: ignore[attr-defined]
    ground.direction = -1  # type: ignore[attr-defined]
    out = solve_ivp(
        move,
        (0.0, 20.0),
        [0.0, height, speed * math.cos(angle), speed * math.sin(angle), hung[1], 0.0],
        events=(touch, ground),
        method="DOP853",
        rtol=1e-11,
        atol=1e-12,
        max_step=0.005,
    )
    if len(out.t_events[0]) == 0:
        return None
    where = out.y_events[0][0]
    return {
        "t": float(out.t_events[0][0]),
        "x": float(where[0]),
        "y": float(where[1]),
        "target": float(where[4]),
        "ax": float(move(0.0, where)[2]),
        "ay": float(move(0.0, where)[3]),
    }
