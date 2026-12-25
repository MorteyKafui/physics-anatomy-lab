import numpy as np

from pa_validation.induction import bar_flux, coil_inductance


def test_all_of_a_long_magnets_flux_is_in_a_ring_round_its_middle() -> None:
    whole = 0.4 * np.pi * 0.008**2
    assert np.isclose(bar_flux(0.008, 0.6, 0.4, 0.012, 0), whole, rtol=5e-3)


def test_far_off_it_is_a_dipole() -> None:
    # Through a small ring on the axis, B = Br V / (2 pi z^3).
    z, b = 0.5, 0.005
    field = 0.4 * np.pi * 0.008**2 * 0.05 / (2 * np.pi * z**3)
    assert np.isclose(bar_flux(0.008, 0.05, 0.4, b, z), field * np.pi * b**2, rtol=1e-2)


def test_inductance_goes_as_the_square_of_the_turns() -> None:
    one, two = coil_inductance(100, 0.02, 0.01, 6), coil_inductance(200, 0.02, 0.01, 6)
    assert np.isclose(two / one, 4)
