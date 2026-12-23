"""The proofs in pa_validation/invariants.py, and the rules that are false.

Each proof is also run with the guard it depends on taken away. It must then fail: a proof that
still went through would be proving nothing.
"""

import pytest

from pa_validation import invariants as inv


@pytest.mark.parametrize("name", inv.PROVED)
def test_proved(name):
    assert inv.PROVED[name]()


@pytest.mark.parametrize(("rule", "proved"), inv.step_rules_are_inductive().items())
def test_step_rules_hold_for_any_number_of_readings(rule, proved):
    assert proved, rule


@pytest.mark.parametrize("points", [2, 5, 8])
def test_r_squared_is_at_most_one_for_school_tables(points):
    assert inv.fit_explains_no_more_than_everything(points)


def test_the_proofs_fail_without_what_they_depend_on():
    assert not inv.event_order_is_total(use_id=False)
    assert not inv.step_rules_are_inductive(exam_guard=False)["exam-shows-no-hint"]
    assert not inv.bench_clock_never_runs_back(clamp=False)
    assert not inv.marks_stay_in_range(floor=False)


def test_rules_that_are_false():
    assert not inv.a_finished_measure_has_readings()
    assert not inv.rounding_is_the_same_either_side_of_zero()
