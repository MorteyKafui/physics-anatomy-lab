import numpy as np

from pa_validation.hydrogen import level, line


def test_it_takes_13_6_volts_to_free_the_electron() -> None:
    assert np.isclose(level(1, 1836.15), -13.598, atol=1e-3)


def test_the_red_line_is_where_it_is_measured() -> None:
    # H-alpha is 656.28 nm in air and 656.46 nm in a vacuum.
    assert np.isclose(line(3, 2, 1836.15) * 1e9, 656.46, atol=0.02)


def test_heavy_hydrogen_is_a_little_bluer() -> None:
    shift = line(3, 2, 1836.15) - line(3, 2, 3670.48)
    assert np.isclose(shift * 1e9, 0.178, atol=0.003)
