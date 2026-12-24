import numpy as np

from pa_validation.doppler import boom, run

BESIDE = {"start": -80.0, "along": 0.0, "sound": 343.0}


def test_a_siren_that_stands_still_is_heard_as_it_is() -> None:
    out = run(pitch=700, speed=0, aside=10, seconds=1.0, **BESIDE)
    assert np.isclose(out["heard"], 700, rtol=1e-9)
    assert np.isclose(out["ago"], np.hypot(80, 10) / 343, rtol=1e-9)


def test_straight_ahead_and_straight_behind() -> None:
    ahead = run(pitch=700, speed=34.3, aside=0, seconds=1.0, **BESIDE)
    behind = run(pitch=700, speed=34.3, aside=0, seconds=4.0, **BESIDE)
    assert np.isclose(ahead["heard"], 700 / 0.9, rtol=1e-6)
    assert np.isclose(behind["heard"], 700 / 1.1, rtol=1e-6)


def test_a_listener_who_moves_meets_the_crests_more_or_less_often() -> None:
    to = run(pitch=700, speed=0, aside=0, seconds=1.0, walks=-34.3, **BESIDE)
    away = run(pitch=700, speed=0, aside=0, seconds=1.0, walks=34.3, **BESIDE)
    assert np.isclose(to["heard"], 700 * 1.1, rtol=1e-6)
    assert np.isclose(away["heard"], 700 * 0.9, rtol=1e-6)


def test_the_drop_is_slower_from_further_off() -> None:
    near = run(pitch=700, speed=30, aside=2, seconds=2.5, **BESIDE)
    far = run(pitch=700, speed=30, aside=50, seconds=2.5, **BESIDE)
    assert near["heard"] > far["heard"] > 700


def test_the_first_sound_from_a_siren_faster_than_sound_comes_on_the_mach_cone() -> None:
    now = boom(pitch=600, speed=686.4, start=-80, aside=20, sound=343.2, later=20)
    # At twice the speed of sound the cone's half-angle is 30 degrees, whose cotangent is root 3.
    assert abs(now["past"] - 20 * 3**0.5) < 1e-2
    # Long after, f c / (v + c), and f c / (v - c) backwards.
    assert abs(now["after"] - 200) < 0.1
    assert abs(now["before"] + 600) < 0.1
