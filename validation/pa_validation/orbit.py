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
