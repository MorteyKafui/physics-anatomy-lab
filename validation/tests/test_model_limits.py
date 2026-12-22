import json
import math
from pathlib import Path

import pytest

from pa_validation.model_limits import (
    PRANDTL,
    Flask,
    Wire,
    build_fixture,
    density,
    neck_pipe_frequency,
    speed_of_sound,
    stiffness_factor,
    stretch_factor,
    viscosity,
    wall_slowing,
)

FIXTURE = Path(__file__).resolve().parent.parent / "fixtures" / "model-limits.json"
WIRE = Wire(0.0124 * 0.0254)
TENSION = 24.394041875


def test_a_small_swing_shifts_the_note_by_three_eighths_kappa_a_squared() -> None:
    k = math.pi / 0.39
    kappa = WIRE.young * WIRE.area * k * k / (4 * TENSION)
    a = 1e-4
    shift = stretch_factor(WIRE, TENSION, 0.39, a) - 1
    assert shift == pytest.approx(3 * kappa * a * a / 8, rel=1e-3)


def test_a_stiff_pinned_wire_follows_the_exact_root_one_plus_b_n_squared() -> None:
    wire = Wire(0.001)
    b = math.pi**2 * wire.young * wire.inertia / (10.0 * 0.1**2)
    for n in (1, 2, 3):
        assert stiffness_factor(wire, 10.0, 0.1, n) == pytest.approx(
            math.sqrt(1 + b * n * n), rel=1e-5
        )


@pytest.mark.parametrize("radius", [0.01, 0.02, 0.04])
def test_a_wide_tube_slows_sound_as_kirchhoff_says(radius: float) -> None:
    for f in (256.0, 512.0):
        nu = viscosity(28.0) / density(28.0)
        kirchhoff = math.sqrt(nu / (4 * math.pi * f)) / radius * (1 + 0.4 / math.sqrt(PRANDTL))
        assert wall_slowing(radius, f, 28.0) == pytest.approx(kirchhoff, rel=0.02)


def test_a_narrow_neck_moves_as_one_plug_and_a_wide_one_does_not() -> None:
    c = speed_of_sound(28.0)
    narrow = Flask(550e-6, 0.002, 0.03)
    wide = Flask(550e-6, 0.02, 0.15)
    for flask, tol in ((narrow, 1e-3), (wide, None)):
        area = math.pi * flask.neck_radius**2
        length = flask.neck_length + flask.end_correction * flask.neck_radius
        lumped = c / (2 * math.pi) * math.sqrt(area / (flask.bulb_volume * length))
        f = neck_pipe_frequency(flask, 0.0, 28.0)
        if tol:
            assert f == pytest.approx(lumped, rel=tol)
        else:
            assert f < 0.95 * lumped


def test_the_fixture_is_this_models_output() -> None:
    saved = json.loads(FIXTURE.read_text(encoding="utf-8"))
    fresh = build_fixture()
    for key, field in (
        ("stretch", "factor"),
        ("stiffness", "factor"),
        ("wall", "slowing"),
        ("neck", "frequency"),
    ):
        assert len(saved[key]) == len(fresh[key])
        for a, b in zip(saved[key], fresh[key], strict=True):
            assert a[field] == pytest.approx(b[field], rel=1e-9)
