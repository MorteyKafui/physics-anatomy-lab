import numpy as np

from pa_validation.decay import left_after, shown, window_share


def test_half_are_left_after_a_half_life_give_or_take_the_root() -> None:
    out = left_after(10_000, 70, 70)
    assert np.isclose(out["mean"], 5000)
    assert np.isclose(out["sd"], 50)


def test_a_slow_count_misses_next_to_nothing() -> None:
    assert np.isclose(shown(5, 2e-4), 5, rtol=0.02)


def test_a_window_close_up_fills_half_the_sphere() -> None:
    assert np.isclose(window_share(0.01, 1e-6), 0.5, atol=1e-3)
    assert np.isclose(window_share(0.01, 0.2), 0.01**2 / (4 * 0.2**2), rtol=0.01)
