import numpy as np

from pa_validation.floating import dent_depth, hung, pin_held

G = 9.81


def test_a_block_half_as_dense_floats_half_under() -> None:
    out = hung(0.0036, 0.04, 500, 1000, 0.1, G)
    assert np.isclose(out["depth"], 0.02)
    assert abs(out["pull"]) < 1e-9


def test_an_upright_edge_is_root_two_lengths_deep() -> None:
    ell = np.sqrt(0.0728 / (998 * G))
    assert np.isclose(dent_depth(np.pi / 2, 0.0728, 998, G), np.sqrt(2) * ell, rtol=1e-6)


def test_a_hair_thin_pin_is_held_by_surface_tension_alone() -> None:
    assert np.isclose(pin_held(1e-6, np.pi / 2, 0.0728, 998, G), 2 * 0.0728, rtol=1e-2)
