import math

import pytest

from pa_validation.orbit import AU, GM, YEAR, path

CIRCLE = math.sqrt(GM) * AU / YEAR / 1000  # km/s round the Sun at 1 AU


def test_the_earth_comes_back_after_a_year() -> None:
    period = 2 * math.pi / math.sqrt(GM)
    assert period == pytest.approx(1, abs=1e-4)
    now = path(1, 0, 1, CIRCLE, [period / 2, period])
    assert now[0]["x"] == pytest.approx(-1, abs=1e-8)
    assert now[1]["x"] == pytest.approx(1, abs=1e-8)
    assert now[1]["y"] == pytest.approx(0, abs=1e-7)


def test_a_heavy_planet_goes_round_sooner() -> None:
    heavy = 0.1
    speed = CIRCLE * math.sqrt(1 + heavy)
    period = 1 / math.sqrt(GM * (1 + heavy)) * 2 * math.pi
    now = path(1, heavy, 1, speed, [period])[0]
    assert (now["x"], now["y"]) == pytest.approx((1, 0), abs=1e-7)


def test_past_escape_speed_it_never_turns_back() -> None:
    far = path(1, 0, 1, CIRCLE * 1.5, [5.0, 50.0])
    r = [math.hypot(p["x"], p["y"]) for p in far]
    assert r[1] > 5 * r[0]
