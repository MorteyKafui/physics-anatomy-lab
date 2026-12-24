import math

import numpy as np
from scipy import special

from pa_validation import ripple

K = 270.0
PLACES = [(0.05, 0.0), (0.05, 0.03), (0.1, -0.08)]


def test_long_waves_go_at_the_square_root_of_g_h_and_lose_nothing_to_the_skin() -> None:
    w = ripple.wave(0.5, 0.005)
    assert math.isclose(w["speed"], math.sqrt(ripple.G * 0.005), rel_tol=2e-3)
    assert math.isclose(w["group"], w["speed"], rel_tol=5e-3)


def test_the_column_gives_the_well_known_formula() -> None:
    for k in (50, 300, 900):
        square = (ripple.G * k + ripple.TENSION / ripple.DENSITY * k**3) * math.tanh(k * 0.006)
        assert math.isclose(2 * math.pi * ripple.frequency_of(k, 0.006), math.sqrt(square))


def test_the_mathieu_functions_are_scipys_where_those_are_right() -> None:
    q = 30.0
    for even in (True, False):
        own = ripple.Mathieu(q, even)
        cem = special.mathieu_cem if even else special.mathieu_sem
        one, two = (
            (special.mathieu_modcem1, special.mathieu_modcem2)
            if even
            else (special.mathieu_modsem1, special.mathieu_modsem2)
        )
        for m in (1, 2, 5, 8):
            shape = own.angular(m, np.array([0.3, 0.9, 2.0]))
            theirs = np.array([cem(m, q, np.degrees(v))[0] for v in (0.3, 0.9, 2.0)])
            assert np.allclose(np.abs(shape), np.abs(theirs), atol=1e-8)
            ratio = own.outgoing(m, 1.2)[0] / own.outgoing(m, 0.4)[0]
            there = [one(m, q, u)[0] + 1j * two(m, q, u)[0] for u in (1.2, 0.4)]
            assert np.isclose(ratio, there[0] / there[1], rtol=1e-7)


def test_a_wall_met_at_a_slant_by_both_ways() -> None:
    # The order SciPy numbers wrongly counts here.
    k = 317.0
    for turn in (150, 179):

        def slope(s, turn=turn):  # noqa: ANN001, ANN202
            return 1j * k * np.exp(1j * turn * s)

        exact = ripple.flat_wall(k, 0.05, slope, 28)
        panels, _ = ripple.wall(
            k,
            ((0.0, 0.0), 0.05, 0.0, 0.0),
            lambda at, _way, f=slope: f(-at[:, 1]),
            PLACES,
            count=40,
        )
        assert np.allclose([exact(-y, x) for x, y in PLACES], panels, atol=3e-4)


def test_a_gap_by_mathieu_functions_and_by_panels() -> None:
    def comes(y):  # noqa: ANN001, ANN202
        return np.exp(1j * 80 * y)

    exact = ripple.gap(K, 0.01, comes, 16)
    panels, moved = ripple.gaps(K, [(-0.01, 0.01)], comes, PLACES)
    assert moved < 1e-4
    assert np.allclose([exact(y, x) for x, y in PLACES], panels, atol=2e-5)


def test_a_flat_wall_by_mathieu_functions_and_by_panels() -> None:
    exact = ripple.flat_wall(K, 0.03, lambda s: np.full_like(s, 1j * K, dtype=complex), 22)
    panels, moved = ripple.wall(
        K,
        ((0.0, 0.0), 0.03, 0.0, 0.0),
        lambda at, way: 1j * K * way[:, 0] * np.exp(1j * K * at[:, 0]),
        PLACES,
        count=24,
    )
    assert moved < 1e-3
    assert np.allclose([exact(y, x) for x, y in PLACES], panels, atol=1e-4)


def test_an_edge_keeps_the_energy_that_arrives() -> None:
    e = ripple.over_edge(10, 0.008, 0.002, 0.6)
    assert e["out"] < 0.6
    assert math.isclose(1 + e["back"], e["on"])
