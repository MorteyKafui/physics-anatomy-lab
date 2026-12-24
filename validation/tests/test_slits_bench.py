import math

import pytest

from pa_validation.slits_bench import bright_fringe, brightness, grating_brightness, path_difference

NM, MM = 1e-9, 1e-3


def test_close_to_the_middle_the_fringes_are_lambda_d_over_d_apart() -> None:
    lam, dist, d = 650 * NM, 0.7, 0.2 * MM
    for m in (1, 2, 3):
        assert bright_fringe(m, lam, dist, d) == pytest.approx(m * lam * dist / d, rel=1e-4)


def test_a_fine_grating_throws_its_light_wide_of_the_simple_formula() -> None:
    lam, dist, d = 650 * NM, 0.7, MM / 600
    y = bright_fringe(1, lam, dist, d)
    assert y is not None
    assert y == pytest.approx(dist * math.tan(math.asin(lam / d)), rel=1e-5)
    assert y > 1.08 * lam * dist / d


def test_no_fringe_past_a_right_angle() -> None:
    assert bright_fringe(3, 650 * NM, 0.7, MM / 600) is None


def test_bright_where_the_paths_differ_by_whole_waves_and_dark_between() -> None:
    lam, dist, d, a = 532 * NM, 0.6, 0.2 * MM, 0.04 * MM
    bright = bright_fringe(1, lam, dist, d)
    assert bright is not None
    assert path_difference(bright, dist, d) == pytest.approx(lam, rel=1e-9)
    assert brightness(2, a, d, lam, bright / 2, dist) == pytest.approx(0.0, abs=1e-6)
    assert brightness(2, a, d, lam, bright, dist) == pytest.approx(
        brightness(1, a, d, lam, bright, dist), rel=1e-5
    )


def test_a_grating_throws_spots_where_neighbours_are_whole_waves_apart() -> None:
    lam, dist, d = 650 * NM, 0.6, MM / 300
    y = bright_fringe(1, lam, dist, d)
    assert y is not None
    at, half_way, side = grating_brightness(d, d / 3, lam, dist, 1.5 * MM, [y, y / 2, y + 4 * MM])
    # One gap, a third of the spacing wide, sends (sin(pi/3) / (pi/3))**2 of its light there.
    assert at == pytest.approx((math.sin(math.pi / 3) / (math.pi / 3)) ** 2, abs=0.01)
    assert half_way < 1e-3
    assert side < 1e-3
