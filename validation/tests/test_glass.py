import numpy as np

from pa_validation.glass import bent, deviation, reflected, seen_depth, shift, through_dish


def test_the_least_time_path_obeys_snell() -> None:
    for n in (1.33, 1.52, 1.78):
        for i in (10.0, 45.0, 80.0):
            assert np.isclose(
                np.sin(np.radians(i)), n * np.sin(np.radians(bent(1, n, i))), rtol=1e-6
            )


def test_a_symmetrical_path_turns_least() -> None:
    n = 1.52
    best = np.degrees(np.arcsin(n * 0.5))
    assert deviation(n, 60, best) < min(deviation(n, 60, best - 3), deviation(n, 60, best + 3))


def test_straight_on_four_percent_comes_back_and_nothing_moves_sideways() -> None:
    assert np.isclose(reflected(1, 1.5, 0), 0.04, rtol=1e-12)
    assert shift(1.5, 60, 0.001) < 1e-3


def test_looking_nearly_straight_in_a_mark_seems_real_over_n_deep() -> None:
    assert np.isclose(seen_depth(1.5, 60, 0.5), 40, rtol=1e-4)
    assert seen_depth(1.5, 60, 60) < 30


def test_through_a_round_wall_only_a_ray_from_the_middle_goes_straight_on() -> None:
    assert np.allclose(through_dish(1.333, 112, (0, 0), (0.6, -0.8)), (0.6, -0.8))
    x, y = through_dish(1.333, 112, (60, 0), (0, -1))
    # It bends away from the normal, back toward the line through the middle.
    assert x < 0 and np.isclose(np.hypot(x, y), 1)
