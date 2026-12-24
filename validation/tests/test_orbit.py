import math

import pytest

from pa_validation.orbit import AU, EARTH_GM, EARTH_RADIUS, GM, YEAR, path, satellite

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


def test_a_satellite_a_day_out_goes_round_with_the_earth() -> None:
    day = 86164.1
    r = (EARTH_GM * (day / 2 / math.pi) ** 2) ** (1 / 3)
    assert r == pytest.approx(42164, abs=1)
    end = satellite(r, math.sqrt(EARTH_GM / r), [day / 3600])["points"][0]  # type: ignore[index]
    assert (end["x"], end["y"]) == pytest.approx((r, 0), abs=1e-2)


def test_dropped_too_slowly_it_meets_the_ground() -> None:
    # From rest at r0 to R: the fall of a straight-line orbit, worked out by hand.
    r0 = 42200.0
    share = EARTH_RADIUS / r0
    swing = math.acos(math.sqrt(share)) + math.sqrt(share * (1 - share))
    fall = math.sqrt(r0**3 / (2 * EARTH_GM)) * swing / 3600
    assert satellite(r0, 1e-6, [24.0])["lands"] == pytest.approx(fall, abs=1e-6)
    assert satellite(r0, 3.07, [24.0])["lands"] is None


def test_with_no_gravity_it_goes_straight() -> None:
    a, b, c = satellite(20000.0, 4.0, [1.0, 2.0, 3.0], off=0.5)["points"]  # type: ignore[misc]
    assert b["x"] - a["x"] == pytest.approx(c["x"] - b["x"], rel=1e-9)
    assert (c["vx"], c["vy"]) == pytest.approx((a["vx"], a["vy"]), rel=1e-12)
