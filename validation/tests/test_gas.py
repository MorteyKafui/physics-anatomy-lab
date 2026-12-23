import numpy as np

from pa_validation.gas import GAMMA, R, average_speed, pressure, squeeze

AIR = {"moles": 101325 * 50e-6 / (R * 293.15), "wall": 293.15, "radius": 0.01335}


def test_a_very_quick_squeeze_is_adiabatic() -> None:
    out = squeeze(**AIR, v0=50e-6, v1=25e-6, seconds=1e-5)
    assert np.isclose(out["temperature"], 293.15 * 2 ** (GAMMA - 1), rtol=2e-3)


def test_a_very_slow_squeeze_is_isothermal() -> None:
    out = squeeze(**AIR, v0=50e-6, v1=25e-6, seconds=2e4)
    assert np.isclose(out["pressure"], pressure(AIR["moles"], 293.15, 25e-6), rtol=1e-4)


def test_the_average_speed_is_the_closed_form() -> None:
    assert np.isclose(average_speed(300), np.sqrt(8 * R * 300 / (np.pi * 0.0289647)), rtol=1e-10)
