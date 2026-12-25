import numpy as np

from pa_validation.ac_circuit import settled


def test_a_resistor_alone_is_ohms_law_with_no_lag() -> None:
    out = settled(6, 50, 20, None, 0, None)
    assert np.isclose(out["current"], 0.3)
    assert abs(out["phase"]) < 1e-9


def test_a_coil_makes_the_current_late_and_a_capacitor_early() -> None:
    assert settled(6, 200, 5, 0.05, 1, None)["phase"] > 1
    assert settled(6, 200, 5, None, 0, 10e-6)["phase"] < -1


def test_at_resonance_only_the_resistance_is_left() -> None:
    f = 1 / (2 * np.pi * np.sqrt(0.05 * 10e-6))
    out = settled(6, f, 20, 0.05, 3, 10e-6)
    assert np.isclose(out["current"], 6 / 23, rtol=1e-6)
