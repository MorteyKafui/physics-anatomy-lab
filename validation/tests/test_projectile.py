import math

import pytest

from pa_validation.projectile import flight


def test_with_no_air_it_is_the_parabola() -> None:
    u, a, g = 4.0, math.radians(40), 9.8
    out = flight(0.064, 0.025, u, a, 0.0, g, 0.0)
    assert out["range"] == pytest.approx(u**2 * math.sin(2 * a) / g, rel=1e-9)
    assert out["time"] == pytest.approx(2 * u * math.sin(a) / g, rel=1e-9)


def test_air_shortens_a_light_ball_far_more_than_a_steel_one() -> None:
    args = (4.0, math.radians(45), 0.2, 9.8)
    free = flight(1, 0.04, *args, 0.0)["range"]
    steel = flight(0.064, 0.025, *args, 1.204)["range"]
    light = flight(0.0027, 0.04, *args, 1.204)["range"]
    assert isinstance(free, float) and isinstance(steel, float) and isinstance(light, float)
    assert 0 < free - steel < 0.01
    assert free - light > 0.1


def test_falling_a_long_way_it_reaches_a_steady_speed() -> None:
    mass, d, g, air = 0.0027, 0.04, 9.8, 1.204
    pushed = air * math.pi * d**3 / 6
    steady = math.sqrt((mass - pushed) * g / (0.5 * air * 0.47 * math.pi * d**2 / 4))
    out = flight(mass, d, 0.1, 0.0, 200.0, g, air)
    assert out["vy"] == pytest.approx(-steady, rel=1e-6)
