"""Machine-checked proofs of rules the lab relies on, with the Z3 theorem prover.

A test tries examples; these are proofs. To prove a rule, Z3 is asked for a case that breaks it,
over *every* value the variables can take, and answers that there is none ("unsat"). What is
proved is the rule written here, which restates a few lines of TypeScript: it says nothing about a
slip in copying it, and numbers here are real numbers, not floating point. The property tests in
packages/*/test/invariants.test.ts run the real code against the same rules.

docs/explanation/invariants.md lists every rule, where it is in the code and how far it is proved.
"""

from __future__ import annotations

from collections.abc import Callable

import sympy
import z3

Claim = z3.BoolRef


def holds(claim: Claim, *given: Claim) -> bool:
    """True when `claim` is proved from `given`; False when a counterexample exists."""
    solver = z3.Solver()
    solver.set("timeout", 60_000)
    solver.add(*given, z3.Not(claim))
    answer = solver.check()
    if answer == z3.unknown:
        raise RuntimeError(f"Z3 could not decide: {solver.reason_unknown()}")
    return answer == z3.unsat


def possible(*given: Claim) -> bool:
    """The assumptions can all be true at once, so a proof from them is not empty."""
    solver = z3.Solver()
    solver.add(*given)
    return solver.check() == z3.sat


# --- The event log's order: compareEvents, packages/engine/src/events/types.ts ---------------


def _event(name: str) -> tuple[z3.ArithRef, z3.ArithRef, z3.ArithRef]:
    # Strings are compared only by a total order on them, so integers stand for them.
    return tuple(z3.Int(f"{name}_{part}") for part in ("seq", "device", "id"))  # type: ignore


def _before(a, b, use_id: bool = True) -> Claim:
    return z3.Or(
        a[0] < b[0],
        z3.And(a[0] == b[0], a[1] < b[1]),
        z3.And(a[0] == b[0], a[1] == b[1], a[2] < b[2]) if use_id else z3.BoolVal(False),
    )


def event_order_is_total(use_id: bool = True) -> bool:
    """Two different events are always in one order, and the order is transitive."""
    a, b, c = _event("a"), _event("b"), _event("c")
    return (
        holds(z3.Xor(_before(a, b, use_id), _before(b, a, use_id)), a[2] != b[2])
        and holds(z3.Not(_before(a, a, use_id)))
        and holds(_before(a, c, use_id), _before(a, b, use_id), _before(b, c, use_id))
    )


# --- The guided steps, for any number of readings: packages/engine/src/steps/machine.ts -------
#
# TLC checks spec/GuidedSteps.tla exhaustively for two readings. Here the same rules are shown to
# be inductive: true at the start, and kept by every command from any state where they hold. That
# covers attempts of any length with any number of readings.

_ANALYSE, _MEASURE, _TABULATE, _STEPS = 5, 2, 3, 8


class _State:
    def __init__(self, tag: str):
        sets = z3.ArraySort(z3.IntSort(), z3.BoolSort())
        self.exam = z3.Bool(f"exam{tag}")
        self.step = z3.Int(f"step{tag}")
        self.completed = [z3.Bool(f"done{i}{tag}") for i in range(_STEPS)]
        self.readings = z3.Const(f"readings{tag}", sets)
        self.deleted = z3.Const(f"deleted{tag}", sets)
        self.recorded = z3.Const(f"recorded{tag}", sets)
        self.hint = z3.Bool(f"hint{tag}")
        self.feedback = z3.Bool(f"feedback{tag}")
        self.accepted = z3.Bool(f"accepted{tag}")

    FIELDS = (
        "exam",
        "step",
        "completed",
        "readings",
        "deleted",
        "recorded",
        "hint",
        "feedback",
        "accepted",
    )


def _same(s: _State, t: _State, *but: str) -> list[Claim]:
    out: list[Claim] = []
    for f in _State.FIELDS:
        if f in but:
            continue
        a, b = getattr(s, f), getattr(t, f)
        out += [x == y for x, y in zip(a, b, strict=True)] if f == "completed" else [a == b]
    return out


def _commands(s: _State, t: _State, r: z3.ArithRef, exam_guard: bool) -> dict[str, Claim]:
    """Each command `decide` accepts, as a relation between the states before and after it."""
    to = t.step
    open_ = z3.And([z3.Implies(to > i, s.completed[i]) for i in range(_STEPS)])
    any_reading = z3.Exists([z3.Int("q")], z3.Select(s.readings, z3.Int("q")))
    coach = z3.Not(s.exam) if exam_guard else z3.BoolVal(True)
    return {
        "go-to-step": z3.And(to >= 0, to < _STEPS, to != s.step, open_, *_same(s, t, "step")),
        "complete-step": z3.And(
            z3.Implies(s.step == _MEASURE, any_reading),
            *[t.completed[i] == z3.Or(s.completed[i], s.step == i) for i in range(_STEPS)],
            *_same(s, t, "completed"),
        ),
        "record-reading": z3.And(
            s.step == _MEASURE,
            z3.Not(z3.Select(s.readings, r)),
            z3.Not(z3.Select(s.deleted, r)),
            t.readings == z3.Store(s.readings, r, True),
            t.recorded == z3.Store(s.recorded, r, True),
            *_same(s, t, "readings", "recorded"),
        ),
        "delete-reading": z3.And(
            z3.Or(s.step == _MEASURE, s.step == _TABULATE),
            z3.Select(s.readings, r),
            t.readings == z3.Store(s.readings, r, False),
            t.deleted == z3.Store(s.deleted, r, True),
            *_same(s, t, "readings", "deleted"),
        ),
        "restore-reading": z3.And(
            z3.Select(s.deleted, r),
            t.deleted == z3.Store(s.deleted, r, False),
            t.readings == z3.Store(s.readings, r, True),
            *_same(s, t, "readings", "deleted"),
        ),
        "set-help-level": z3.And(coach, *_same(s, t)),
        "show-hint": z3.And(coach, t.hint, *_same(s, t, "hint")),
        "read-feedback": z3.And(s.completed[_ANALYSE], t.feedback, *_same(s, t, "feedback")),
        "reveal-accepted-value": z3.And(
            s.completed[_ANALYSE], s.feedback, t.accepted, *_same(s, t, "accepted")
        ),
    }


def _rules(s: _State) -> dict[str, Claim]:
    q = z3.Int("any")
    has = lambda name: z3.Select(getattr(s, name), q)  # noqa: E731
    return {
        "exam-shows-no-hint": z3.Implies(s.exam, z3.Not(s.hint)),
        "no-reading-lost": z3.ForAll(
            [q], z3.Implies(has("recorded"), z3.Or(has("readings"), has("deleted")))
        ),
        "a-reading-is-kept-or-deleted-not-both": z3.ForAll(
            [q], z3.Not(z3.And(has("readings"), has("deleted")))
        ),
        "accepted-value-locked": z3.Implies(s.accepted, z3.And(s.completed[_ANALYSE], s.feedback)),
        "feedback-after-analysis": z3.Implies(s.feedback, s.completed[_ANALYSE]),
        "steps-open-in-order": z3.And(
            s.step >= 0,
            s.step < _STEPS,
            *[z3.Implies(s.step > i, s.completed[i]) for i in range(_STEPS)],
        ),
    }


def _start(s: _State) -> Claim:
    empty = z3.K(z3.IntSort(), False)
    return z3.And(
        s.step == 0,
        *[z3.Not(c) for c in s.completed],
        s.readings == empty,
        s.deleted == empty,
        s.recorded == empty,
        z3.Not(s.hint),
        z3.Not(s.feedback),
        z3.Not(s.accepted),
    )


def step_rules_are_inductive(exam_guard: bool = True) -> dict[str, bool]:
    """Each rule of the step machine: true at the start and kept by every command."""
    s, t, r = _State(""), _State("'"), z3.Int("r")
    before, after = _rules(s), _rules(t)
    commands = _commands(s, t, r, exam_guard)
    return {
        name: holds(before[name], _start(s))
        and all(holds(after[name], *before.values(), c) for c in commands.values())
        for name in before
    }


def completed_steps_never_shrink() -> bool:
    s, t, r = _State(""), _State("'"), z3.Int("r")
    kept = z3.And([z3.Implies(a, b) for a, b in zip(s.completed, t.completed, strict=True)])
    return all(holds(kept, c) for c in _commands(s, t, r, True).values())


def a_finished_measure_has_readings() -> bool:
    """False: a reading may be deleted after Measure is finished."""
    s, t, r = _State(""), _State("'"), z3.Int("r")
    some = lambda x: z3.Exists([z3.Int("q")], z3.Select(x.readings, z3.Int("q")))  # noqa: E731
    rule = lambda x: z3.Implies(x.completed[_MEASURE], some(x))  # noqa: E731
    given = [*_rules(s).values(), rule(s)]
    return all(holds(rule(t), *given, c) for c in _commands(s, t, r, True).values())


# --- The bench clock: packages/engine/src/clock/clock.ts --------------------------------------


def bench_clock_never_runs_back(clamp: bool = True) -> bool:
    """A later wall time is never an earlier bench time, across any two changes of the clock."""
    start, bench, r0, r1, r2, at, w1, w2 = z3.Reals("start bench r0 r1 r2 at w1 w2")
    speeds = [z3.Or([r == v for v in (0, z3.Q(1, 2), 1, 2)]) for r in (r0, r1, r2)]
    # A pause or change of speed starts a segment no earlier than the last one (Math.max).
    new = z3.If(at > start, at, start) if clamp else at

    def two(w):
        """Before the new segment: rate r0 up to `start`, where the bench reads `bench`; then r1."""
        return z3.If(w < start, bench + (w - start) * r0, bench + (w - start) * r1)

    def read(w):
        """benchTime: it stops looking at the first segment that starts after `w`."""
        return z3.If(z3.Or(w < start, w < new), two(w), two(new) + (w - new) * r2)

    return holds(read(w1) <= read(w2), *speeds, w1 <= w2)


# --- Marks: packages/experiments/src/exam-marks.ts ---------------------------------------------


def marks_stay_in_range(floor: bool = True) -> bool:
    """`max(0, 2 - n)` for n mistakes, and precautions min(n, 2), are from 0 to 2."""
    n = z3.Int("n")
    lost = z3.If(2 - n > 0, 2 - n, 0) if floor else 2 - n
    precautions = z3.If(n >= 2, 2, n)
    return holds(z3.And(lost >= 0, lost <= 2, precautions >= 0, precautions <= 2), n >= 0)


# --- Graphs and instruments: packages/analysis/src/graph.ts, packages/instruments ---------------


def _round(x: z3.ArithRef) -> z3.ArithRef:
    return z3.ToReal(z3.ToInt(x + z3.Q(1, 2)))  # Math.round: the floor of x + 1/2


def reading_within_half_a_division() -> bool:
    x, res = z3.Reals("x res")
    q = z3.Real("q")  # x in divisions, so the claim stays linear
    return holds(
        z3.And(_round(q) - q <= z3.Q(1, 2), q - _round(q) <= z3.Q(1, 2)), x == q * res, res > 0
    )


def line_carried_to_an_axis_keeps_its_slope() -> bool:
    """lineToYAxis (and, with x and y exchanged, lineToXAxis)."""
    x1, y1, x2, y2, y0 = z3.Reals("x1 y1 x2 y2 y0")
    slope = z3.Real("slope")
    return holds(
        y2 - y0 == slope * x2,
        x1 != x2,
        slope * (x2 - x1) == y2 - y1,
        y0 == y1 - x1 * slope,
    )


def rounding_is_the_same_either_side_of_zero() -> bool:
    """False: Math.round takes a half upwards, so −12.5 goes to −12 and 12.5 to 13."""
    x = z3.Real("x")
    return holds(_round(-x) == -_round(x))


# --- Physics: packages/physics/src ---------------------------------------------------------------


def lens_formula_is_undone() -> bool:
    """f found from u and v = u f / (u − f) is f."""
    u, f, v = z3.Reals("u f v")
    return holds(u * v == f * (u + v), u > 0, f > 0, u != f, v * (u - f) == u * f)


def no_screen_nearer_than_four_f() -> bool:
    u, f, v = z3.Reals("u f v")
    return holds(u + v >= 4 * f, f > 0, u > f, v > 0, v * (u - f) == u * f)


def voltmeter_reads_no_more_than_the_emf() -> bool:
    """V = E load / (r + rheostat + load), and V ⁄ I is the load."""
    e, r, rh, load, i, v = z3.Reals("E r rh load I V")
    given = [e > 0, r >= 0, rh >= 0, load > 0, i * (r + rh + load) == e, v == i * load]
    return holds(z3.And(v > 0, v <= e, i > 0), *given)


def parallel_is_less_than_either() -> bool:
    a, b, p = z3.Reals("a b p")
    return holds(z3.And(p > 0, p < a, p < b), a > 0, b > 0, p * (a + b) == a * b)


def mixture_ends_between_its_parts() -> bool:
    """And the heat given up equals the heat gained."""
    ch, cc, hot, cold, end = z3.Reals("ch cc hot cold end")
    given = [ch > 0, cc > 0, hot > cold, end * (ch + cc) == ch * hot + cc * cold]
    return holds(z3.And(cold < end, end < hot, ch * (hot - end) == cc * (end - cold)), *given)


def fit_explains_no_more_than_everything(points: int = 3) -> bool:
    """r² ≤ 1 for a set number of points: Cauchy–Schwarz as a sum of squares."""
    xs = sympy.symbols(f"x:{points}", real=True)
    ys = sympy.symbols(f"y:{points}", real=True)
    sxx, syy = sum(x * x for x in xs), sum(y * y for y in ys)
    sxy = sum(x * y for x, y in zip(xs, ys, strict=True))
    # Lagrange's identity: the gap is a sum of squares, so it is never negative.
    gap = sum((xs[i] * ys[j] - xs[j] * ys[i]) ** 2 for i in range(points) for j in range(i))
    return sympy.expand(sxx * syy - sxy * sxy - gap) == 0


PROVED: dict[str, Callable[[], bool]] = {
    "event order is total": event_order_is_total,
    "completed steps never shrink": completed_steps_never_shrink,
    "bench clock never runs back": bench_clock_never_runs_back,
    "marks stay in range": marks_stay_in_range,
    "a reading is within half a division": reading_within_half_a_division,
    "a line carried to an axis keeps its slope": line_carried_to_an_axis_keeps_its_slope,
    "the lens formula is undone": lens_formula_is_undone,
    "no screen nearer than 4f": no_screen_nearer_than_four_f,
    "a voltmeter reads no more than the emf": voltmeter_reads_no_more_than_the_emf,
    "parallel is less than either": parallel_is_less_than_either,
    "a mixture ends between its parts": mixture_ends_between_its_parts,
    "r² is at most 1": fit_explains_no_more_than_everything,
}
