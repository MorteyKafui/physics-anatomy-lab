import numpy as np

from pa_validation.wire_force import field, force

MAGNETS = {"length": 0.06, "height": 0.04, "depth": 0.012, "gap": 0.03, "remanence": 0.4}


def test_far_off_it_is_two_dipoles() -> None:
    # On the axis, B = mu_0 m / (2 pi r^3), with mu_0 m = remanence times volume, twice.
    r = 1.5
    b = field(MAGNETS, np.array([[0, r, 0.0]]))[0]
    moment = 2 * 0.4 * 0.06 * 0.04 * 0.012
    assert np.isclose(b[1], moment / (2 * np.pi * r**3), rtol=5e-3)


def test_wide_poles_close_together_are_even() -> None:
    wide = {"length": 2.0, "height": 2.0, "depth": 1.0, "gap": 0.2, "remanence": 0.4}
    b = field(wide, np.array([[0, 0, 0.0]]))[0][1]
    assert np.isclose(force(wide, 0.05, 3, np.pi / 6), b * 3 * 0.05 * 0.5, rtol=1e-3)


def test_along_the_field_there_is_no_force() -> None:
    assert abs(force(MAGNETS, 0.02, 5, 0)) < 1e-12
