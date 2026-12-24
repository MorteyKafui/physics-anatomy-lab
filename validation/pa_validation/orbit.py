"""A planet and its star, independent of packages/physics.

The TypeScript has one formula for where the planet is. Here both bodies are free to move, each
pulled by the other, and SciPy steps them forward. The planet is then measured from the star.
Astronomical units, years and suns are used inside, so that the numbers stay near one.
"""

import math

from scipy.integrate import solve_ivp

AU = 149597870700.0
YEAR = 365.25 * 86400
SUN_GM = 1.3271244e20
#: The Sun's G M in AU**3 / year**2.
GM = SUN_GM * YEAR**2 / AU**3


def path(
    star: float, planet: float, distance: float, speed: float, times: list[float]
) -> list[dict[str, float]]:
    """Masses in suns, distance in AU, speed in km/s, times in years: x, y in AU, v in km/s."""
    per_year = speed * 1000 * YEAR / AU
    total = star + planet
    # Shared so that the pair as a whole stands still.
    start = [
        -distance * planet / total,
        0.0,
        distance * star / total,
        0.0,
        0.0,
        -per_year * planet / total,
        0.0,
        per_year * star / total,
    ]

    def move(_t: float, s: list[float]) -> list[float]:
        sx, sy, px, py, svx, svy, pvx, pvy = s
        dx, dy = px - sx, py - sy
        cube = math.hypot(dx, dy) ** 3
        return [
            svx,
            svy,
            pvx,
            pvy,
            GM * planet * dx / cube,
            GM * planet * dy / cube,
            -GM * star * dx / cube,
            -GM * star * dy / cube,
        ]

    out = solve_ivp(
        move, (0.0, max(times)), start, t_eval=times, method="DOP853", rtol=1e-12, atol=1e-13
    )
    kms = AU / YEAR / 1000
    return [
        {
            "t": t,
            "x": float(c[2] - c[0]),
            "y": float(c[3] - c[1]),
            "vx": float((c[6] - c[4]) * kms),
            "vy": float((c[7] - c[5]) * kms),
        }
        for t, c in zip(times, out.y.T, strict=True)
    ]


#: The Earth's G M in km**3 / s**2, and its radius at the equator in km.
EARTH_GM = 398600.4
EARTH_RADIUS = 6378.1


def satellite(
    distance: float, speed: float, times: list[float], off: float | None = None
) -> dict[str, object]:
    """A light satellite in km, km/s and hours: its places, and when it meets the ground.

    Gravity stops at ``off`` hours, if given; the rest is stepped with no pull.
    """

    def move(t: float, s: list[float]) -> list[float]:
        x, y, vx, vy = s
        pull = 0.0 if off is not None and t > off * 3600 else EARTH_GM / math.hypot(x, y) ** 3
        return [vx, vy, -pull * x, -pull * y]

    def ground(_t: float, s: list[float]) -> float:
        return math.hypot(s[0], s[1]) - EARTH_RADIUS

    ground.terminal = True  # type: ignore[attr-defined]
    ground.direction = -1  # type: ignore[attr-defined]

    state = [distance, 0.0, 0.0, speed]
    points: list[dict[str, float]] = []
    lands: float | None = None
    # Stepped in two parts where gravity stops, so that no step straddles the change.
    cuts = [0.0, *([off * 3600] if off is not None else []), max(times) * 3600]
    for start, end in zip(cuts, cuts[1:], strict=False):
        inside = [t for t in times if start < t * 3600 <= end]
        out = solve_ivp(
            move,
            (start, end),
            state,
            t_eval=[*(t * 3600 for t in inside if t * 3600 < end), end],
            events=ground,
            method="DOP853",
            rtol=1e-12,
            atol=1e-9,
            # Going straight, one long step would pass clean through the Earth and not see it.
            max_step=120.0,
        )
        # It may land before the first of the times, and then there are no places at all.
        for t, c in zip(out.t, out.y.T if len(out.t) else (), strict=True):
            if any(abs(t - u * 3600) < 1e-6 for u in inside):
                points.append(
                    {
                        "t": float(t) / 3600,
                        "x": float(c[0]),
                        "y": float(c[1]),
                        "vx": float(c[2]),
                        "vy": float(c[3]),
                    }
                )
        if out.t_events[0].size:
            lands = float(out.t_events[0][0]) / 3600
            break
        state = [float(v) for v in out.y[:, -1]]
    return {"points": points, "lands": lands}
