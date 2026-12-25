import numpy as np

from pa_validation.electrostatics import Spheres, plates


def test_one_sphere_alone_is_a_point() -> None:
    ex, ey, v = Spheres([(0, 0, 3)], 1).at(2, 0)
    assert np.allclose([ex, ey, v], [0.75, 0, 1.5], atol=1e-8)


def test_two_equal_spheres_have_the_known_potential() -> None:
    # Two like spheres nearly touching: each at 2 ln 2 less than... the touching limit is ln 2 * 2.
    near = Spheres([(-1.05, 0, 1), (1.05, 0, 1)], 1)
    assert near.off < 1e-3
    volts = near.volts(np.array([[-2.05, 0, 0.0]]))[0]
    assert abs(volts * np.log(2) - 1) < 0.01


def test_pushes_are_equal_and_opposite() -> None:
    two = Spheres([(-1.5, 0, 5), (1.5, 0, 1)], 1)
    a, b = two.force_on(0), two.force_on(1)
    assert np.isclose(a[0], -b[0], rtol=1e-5)
    assert abs(a[1]) < 1e-6


def test_wide_plates_have_an_even_field() -> None:
    ex, ey, v = plates(100, 1, 10, [(0.2, 3)])[0]
    assert np.allclose([ex, ey, v], [10, 0, -2], atol=1e-3)
