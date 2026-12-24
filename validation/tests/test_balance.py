import numpy as np

from pa_validation.balance import run

RULE = {"rule": 0.12, "length": 1.0, "below": 0.02, "damping": 0.0, "seconds": 0.5}


def test_twice_as_far_balances_half_as_heavy() -> None:
    out = run(middle=0.0, loads=[(0.1, -0.2, 0.008), (0.05, 0.4, 0.008)], **RULE)
    assert abs(out["rest"]) < 1e-6
    assert abs(out["angle"]) < 1e-6


def test_the_rule_weighs_on_its_middle() -> None:
    out = run(middle=0.1, loads=[(0.06, -0.2, 0.008)], **RULE)
    assert abs(out["rest"]) < 1e-6


def test_a_heavier_side_goes_down() -> None:
    out = run(middle=0.0, loads=[(0.1, 0.2, 0.008)], **RULE)
    assert out["angle"] > 0
    assert np.isclose(np.tan(out["rest"]), 0.1 * 0.2 / (0.12 * 0.02 + 0.1 * 0.008), rtol=1e-4)
