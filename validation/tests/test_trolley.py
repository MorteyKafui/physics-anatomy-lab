import numpy as np

from pa_validation.trolley import _acceleration, run


def test_without_wheels_or_rubbing_it_is_g_sin_theta() -> None:
    assert np.isclose(_acceleration(1, 0, 0, 0.2, 9.8, 1), 9.8 * np.sin(0.2), rtol=1e-14)


def test_all_wheel_it_is_a_rolling_disc() -> None:
    # A disc rolls at two thirds of what it would slide at.
    assert np.isclose(_acceleration(1, 1, 0, 0.2, 9.8, 1), 9.8 * np.sin(0.2) * 2 / 3, rtol=1e-12)


def test_what_rubs_brings_it_back_slower_than_it_was_pushed() -> None:
    out = run(0.5, 0.05, 0.05, 0.06, 0.2, 1.5, 1.0, 0.1, 1.5)
    assert out["how"] == "bottom"
    assert 0 < float(str(out["speed"])) < 1.0
