import math

import pytest

from pa_validation.spring import motion, rate, stretch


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
