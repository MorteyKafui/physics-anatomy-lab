import numpy as np
from scipy.constants import epsilon_0

from pa_validation.capacitor import charging, disc_capacitance


def test_far_apart_each_plate_is_a_disc_alone() -> None:
    # An isolated disc holds 8 epsilon_0 a; two of them in turn hold half of that.
    far = disc_capacitance(1, 1000)
    assert np.isclose(far, 4 * epsilon_0, rtol=2e-3)


def test_close_together_it_is_kirchhoffs() -> None:
    d = 0.02
    kirchhoff = epsilon_0 * (np.pi / d + np.log(16 * np.pi / d) - 1)
    assert np.isclose(disc_capacitance(1, d), kirchhoff, rtol=2e-3)


def test_half_of_the_batterys_energy_is_lost_as_heat() -> None:
    end = charging(9, 1e4, 1e-3, 0, 300)
    assert np.isclose(end["heat"], 0.5 * 1e-3 * 81, rtol=1e-9)
