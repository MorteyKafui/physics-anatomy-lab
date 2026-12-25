import numpy as np

from pa_validation.electrostatics import Spheres, plates


def test_one_sphere_alone_is_a_point() -> None:
    ex, ey, v = Spheres([(0, 0, 3)], 1).at(2, 0)
    assert np.allclose([ex, ey, v], [0.75, 0, 1.5], atol=1e-8)


def test_two_equal_spheres_have_maxwells_potential() -> None:
    # Maxwell's coefficients for two spheres of radius 1, 2.5 apart (Smythe, section 5.08).
    apart = 2.5
    b = np.arccosh(apart / 2)
    n = np.arange(1, 80)
    own = np.sinh(b) * np.sum(1 / np.sinh((2 * n - 1) * b))
    other = -np.sinh(b) * np.sum(1 / np.sinh(2 * n * b))
    near = Spheres([(-apart / 2, 0, 1), (apart / 2, 0, 1)], 1)
    assert near.off < 1e-6
    volts = near.volts(np.array([[-apart / 2 - 1, 0, 0.0]]))[0]
    assert np.isclose(volts, 1 / (own + other), rtol=1e-6)


def test_pushes_are_equal_and_opposite() -> None:
    two = Spheres([(-1.5, 0, 5), (1.5, 0, 1)], 1)
    a, b = two.force_on(0), two.force_on(1)
    assert np.isclose(a[0], -b[0], rtol=1e-5)
    assert abs(a[1]) < 1e-6


def test_wide_plates_have_an_even_field() -> None:
    ex, ey, v = plates(4, 1, 10, [(0.2, 0.2)])[0]
    assert np.allclose([ex, ey, v], [10, 0, -2], atol=5e-3)
