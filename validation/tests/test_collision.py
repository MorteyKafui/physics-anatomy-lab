import numpy as np

from pa_validation.collision import run

LEVEL = {"length": 0.13, "drag": 0.0, "tilt": 0.0, "seconds": 2.0}


def test_equal_gliders_swap_speeds_off_perfect_springs() -> None:
    out = run((0.2, 0.2), (0.3, 1.0), (0.5, 0.0), give_back=1.0, **LEVEL)
    assert np.allclose(out["v"], [0.0, 0.5], atol=1e-5)


def test_stuck_gliders_share_one_speed() -> None:
    out = run((0.2, 0.3), (0.3, 1.0), (0.5, -0.1), give_back=0.0, **LEVEL)
    assert np.allclose(out["v"], [(0.2 * 0.5 - 0.3 * 0.1) / 0.5] * 2, atol=1e-6)


def test_a_damped_bumper_gives_back_what_it_should() -> None:
    out = run((0.2, 0.4), (0.3, 1.0), (0.5, 0.0), give_back=0.5, **LEVEL)
    v = np.array(out["v"])
    assert np.isclose(v[1] - v[0], 0.25, atol=2e-4)
