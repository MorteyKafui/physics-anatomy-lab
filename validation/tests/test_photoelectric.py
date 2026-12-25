import numpy as np

from pa_validation.photoelectric import current, photon, stops_at


def test_a_photon_of_green_light() -> None:
    assert np.isclose(photon(550), 2.254, atol=1e-3)


def test_red_light_frees_nothing_from_zinc_however_bright() -> None:
    assert current(650, 1.0, 4.3, 4.3, 5) == 0


def test_the_stopping_voltage_does_not_depend_on_the_plate() -> None:
    assert np.isclose(stops_at(200, 2.36, 4.5), stops_at(200, 4.3, 4.5), atol=1e-9)
    assert np.isclose(stops_at(200, 2.36, 4.5), 4.5 - photon(200), atol=1e-9)
