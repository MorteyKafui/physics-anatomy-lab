import numpy as np

from pa_validation.collision import push, run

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


def test_the_push_gives_back_the_share_of_the_speed_it_should() -> None:
    for e in (0.0, 0.5, 0.97):
        out = push((0.4, 0.2), 0.5, e, 2000.0)
        assert np.isclose(out["parting"], e * 0.5, atol=1e-6)
        assert np.isclose(out["impulse"], 0.2 * out["right"], rtol=1e-9)


def test_a_let_go_spring_gives_all_its_energy_to_the_two() -> None:
    out = push((0.6, 0.2), 0.0, 1.0, 300.0, squeezed=0.0141)
    moving = 0.3 * out["left"] ** 2 + 0.1 * out["right"] ** 2
    assert np.isclose(moving, 150 * 0.0141**2, rtol=1e-6)
    assert np.isclose(0.6 * out["left"], -0.2 * out["right"], rtol=1e-9)
