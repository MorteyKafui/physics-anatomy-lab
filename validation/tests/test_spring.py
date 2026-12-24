import math

import pytest

from pa_validation.spring import chain, motion, rate, stretch


def test_a_spring_that_weighs_nothing_is_the_school_formula() -> None:
    assert rate(0.2, 25, 0) == pytest.approx(math.sqrt(25 / 0.2))


def test_a_light_spring_acts_as_if_a_third_of_it_were_on_the_load() -> None:
    assert rate(0.2, 25, 0.01) == pytest.approx(math.sqrt(25 / (0.2 + 0.01 / 3)), rel=1e-4)


def test_it_hangs_from_half_its_own_weight_as_well() -> None:
    assert stretch(0.2, 25, 0.02, 9.8) == pytest.approx((0.2 + 0.01) * 9.8 / 25, rel=1e-9)


def test_after_one_bounce_it_is_back_a_little_lower() -> None:
    w = 10.0
    period = 2 * math.pi / math.sqrt(w**2 - 1 / 40**2)
    x, v = motion(w, 40, 0.03, [0.0, period])[1]
    assert x == pytest.approx(-0.03 * math.exp(-period / 40), rel=1e-8)
    assert v == pytest.approx(0, abs=1e-8)


def test_two_springs_that_weigh_almost_nothing_add_as_the_books_say() -> None:
    for join, joint in (("series", 12.5), ("parallel", 50.0)):
        w = math.sqrt(joint / 0.1)
        half = chain(0.1, 25, 1e-6, join, 0.0, 9.8, 0.03, [0.0, math.pi / w])
        assert half["stretch"] == pytest.approx(0.1 * 9.8 / joint, rel=1e-4)
        assert half["points"][1]["x"] == pytest.approx(0.03, rel=1e-3)


def test_nothing_is_lost_without_a_drag_and_some_is_with_one() -> None:
    for drag in (0.0, 0.4):
        points = chain(0.1, 25, 0.02, "series", drag, 9.8, 0.03, [0.0, 0.5, 1.5])["points"]
        lost = [p["heat"] for p in points]
        assert abs(lost[0]) < 1e-12
        assert (lost[2] > lost[1] > 0.001) if drag else abs(lost[2]) < 1e-9
