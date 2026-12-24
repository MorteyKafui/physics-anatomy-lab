import numpy as np

from pa_validation.pulled_trolley import run, solve


def test_with_no_wheels_or_rubbing_it_is_the_school_answer() -> None:
    out = solve(mass=0.7, wheels=1e-12, rubbing=0, hanging=0.1, g=9.8, radius=1.0)
    assert np.isclose(out["acceleration"], 0.1 * 9.8 / 0.8, rtol=1e-10)
    assert np.isclose(out["tension"], 0.7 * 0.1 * 9.8 / 0.8, rtol=1e-10)


def test_with_nothing_rubbing_it_coasts_at_the_speed_it_had() -> None:
    out = run(0.7, 0.0480, 0, 0, 0.1, 0.3, 0.95, 1.8)
    assert out["how"] == "bottom"
    coast = float(out["ends"]) - float(out["lands"])
    assert np.isclose(coast, (1.8 - 0.95) / float(out["fastest"]), rtol=1e-8)
