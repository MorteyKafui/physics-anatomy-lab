import numpy as np

from pa_validation.heating_curve import FUSION, ICE, WATER, heat_after, temperature


def test_the_curve_has_its_two_flat_parts() -> None:
    assert temperature(-20 * ICE) == -20
    assert temperature(FUSION / 2) == 0
    assert np.isclose(temperature(FUSION + 50 * WATER), 50)
    assert temperature(FUSION + 100 * WATER + 1) == 100


def test_with_no_loss_the_time_to_melt_is_q_over_p() -> None:
    seconds = 0.2 * (20 * ICE + FUSION / 2) / 300
    out = heat_after(0.2, -20, 300, 0, 20, [seconds])[0]
    assert np.isclose(out["melted"], 0.5, atol=1e-6)


def test_a_weak_heater_never_boils_it() -> None:
    out = heat_after(0.1, -10, 30, 0.5, 20, [40000.0])[0]
    assert np.isclose(out["temperature"], 80, atol=0.01)
