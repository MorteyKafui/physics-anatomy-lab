import numpy as np

from pa_validation.lamp import TUNGSTEN, _current, resistance, settle


def test_the_power_law_is_tungsten_within_5_percent() -> None:
    for t, rho in TUNGSTEN.items():
        law = TUNGSTEN[2200] * resistance(1, 1, 2200, t)
        assert abs(law / rho - 1) < 0.05


def test_warming_ends_where_the_power_balances() -> None:
    for v in (0.5, 3.0, 6.0):
        t = settle(6, 0.06, 2300, v)
        assert np.isclose(v / resistance(6, 0.06, 2300, t), _current(6, 0.06, 2300, v), rtol=1e-7)


def test_at_its_label_it_takes_what_the_label_says() -> None:
    assert np.isclose(_current(6, 0.06, 2300, 6), 0.06, rtol=1e-12)
