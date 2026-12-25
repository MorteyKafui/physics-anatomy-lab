import numpy as np
from scipy.constants import e, m_e

from pa_validation.electron_beam import path_end, speed


def test_a_slow_electron_has_half_m_v_squared() -> None:
    assert np.isclose(0.5 * m_e * speed(100) ** 2, 100 * e, rtol=1e-3)


def test_in_a_small_electric_field_it_is_a_parabola() -> None:
    out = path_end(3000, 8000, 0, 0.1, 0.025)
    assert np.isclose(out["y"], 8000 * 0.1**2 / (4 * 3000), rtol=5e-3)


def test_crossed_fields_let_through_the_speed_e_over_b() -> None:
    out = path_end(2500, speed(2500) * 1e-3, 1e-3, 0.1, 0.025)
    assert abs(out["y"]) < 1e-9
