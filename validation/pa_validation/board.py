"""Circuits built by hand on a board of posts, independent of packages/physics.

The TypeScript replaces each lamp by a resistor and solves a linear network again and again. Here
the unknowns are the posts' potentials, and all of Kirchhoff's current law, with each lamp's own
curve in it, is solved at once by Newton's method, each step shortened until it helps. A fuse over
its rating is opened, worst first, and the board solved again. Volts, amperes, ohms.
"""

import numpy as np
from scipy.optimize import brentq

from pa_validation.lamp import ROOM, resistance

LAMP = (6.0, 0.06, 2300.0)
COLS, ROWS = 5, 4

Part = dict[str, object]


def scatter(rng: np.random.Generator) -> list[Part]:
    """Parts on about two thirds of the gaps between neighbouring posts."""
    kinds = ["cell", "wire", "lamp", "resistor", "gap", "fuse"]
    parts: list[Part] = []
    for r in range(ROWS):
        for c in range(COLS):
            for way, there in (("h", (c + 1, r)), ("v", (c, r + 1))):
                if there[0] >= COLS or there[1] >= ROWS or rng.random() > 0.66:
                    continue
                kind = str(rng.choice(kinds, p=[0.17, 0.3, 0.2, 0.2, 0.05, 0.08]))
                a, b = f"{c}{r}", f"{there[0]}{there[1]}"
                part: Part = {"id": f"{way}{c}{r}", "a": a, "b": b}
                if kind == "cell":
                    plus, minus = (a, b) if rng.random() < 0.5 else (b, a)
                    part = {"id": part["id"], "kind": "cell", "plus": plus, "minus": minus}
                    part |= {"emf": 1.5, "internalResistance": 0.25}
                elif kind == "lamp":
                    part |= {"kind": "lamp"}
                elif kind == "fuse":
                    part |= {"kind": "fuse", "ohms": 0.3, "rating": 0.5}
                else:
                    ohms = {"wire": 0.005, "gap": None}.get(
                        kind, float(rng.choice([0.2, 10, 47, 100, 1000, 10000]))
                    )
                    part |= {"kind": "resistor", "ohms": ohms}
                parts.append(part)
    return parts


def _ends(p: Part) -> tuple[str, str]:
    return (str(p["plus"]), str(p["minus"])) if p["kind"] == "cell" else (str(p["a"]), str(p["b"]))


def _pieces(parts: list[Part]) -> dict[str, str]:
    """Each post's connected piece, by the name of one post in it."""
    piece = {n: n for p in parts for n in _ends(p)}
    for p in parts:
        if p["kind"] != "cell" and p.get("ohms", 1) is None:
            continue
        a, b = (piece[n] for n in _ends(p))
        piece = {n: (a if q == b else q) for n, q in piece.items()}
    return piece


def lamp_amps(v: float) -> float:
    """What a lamp takes at any volts, either way round, however far above its label."""
    volts0, amps0, t0 = LAMP
    size = abs(v)

    def surplus(t: float) -> float:
        lost = volts0 * amps0 * (t**4 - ROOM**4) / (t0**4 - ROOM**4)
        return size * size / resistance(*LAMP, t) - lost

    hot = brentq(surplus, ROOM, t0 * (3 + size), xtol=1e-11, rtol=1e-15) if size else ROOM
    return v / resistance(*LAMP, float(hot))


def currents(parts: list[Part]) -> dict[str, float]:
    """Through each part, from a to b; out of a cell's plus."""
    piece = _pieces(parts)
    unknown = [n for n, q in piece.items() if n != q]
    at = {n: i for i, n in enumerate(unknown)}

    def across(p: Part, x: np.ndarray) -> float:
        va, vb = (x[at[n]] if n in at else 0.0 for n in _ends(p))
        return float(va - vb)

    def through(p: Part, v: float) -> tuple[float, float]:
        """Its current from the first end to the second at v volts, and how fast that grows."""
        if p["kind"] == "cell":
            g = 1 / float(p["internalResistance"])  # type: ignore[arg-type]
            return (v - float(p["emf"])) * g, g  # type: ignore[arg-type]
        if p["kind"] == "lamp":
            d = 1e-5 * max(1.0, abs(v))
            return lamp_amps(v), (lamp_amps(v + d) - lamp_amps(v - d)) / (2 * d)
        g = 0.0 if p["ohms"] is None else 1 / float(p["ohms"])  # type: ignore[arg-type]
        return v * g, g

    def law(x: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        out, slope = np.zeros(len(unknown)), np.zeros((len(unknown), len(unknown)))
        for p in parts:
            i, g = through(p, across(p, x))
            ends = [(at[n], way) for n, way in zip(_ends(p), (1, -1), strict=True) if n in at]
            for n, way in ends:
                out[n] += way * i
                for m, other in ends:
                    slope[n, m] += way * other * g
        return out, slope

    x = np.zeros(len(unknown))
    left, slope = law(x)
    for _ in range(200 if len(unknown) else 0):
        step = np.linalg.solve(slope, left)
        size = 1.0
        while True:
            there, steeper = law(x - size * step)
            if np.linalg.norm(there) < np.linalg.norm(left) or size < 1e-6:
                break
            size /= 2
        if size < 1e-6:
            break
        x, left, slope = x - size * step, there, steeper
    if len(unknown):
        assert np.max(np.abs(left)) < 1e-9
    way = {"cell": -1}
    return {str(p["id"]): way.get(str(p["kind"]), 1) * through(p, across(p, x))[0] for p in parts}


def solved(parts: list[Part]) -> dict[str, object]:
    left = list(parts)
    melted: list[str] = []
    while True:
        now = currents(left)
        over = [p for p in left if p["kind"] == "fuse" and p["ohms"] is not None]
        over = [p for p in over if abs(now[str(p["id"])]) > float(p["rating"])]  # type: ignore[arg-type]
        if not over:
            break
        worst = max(over, key=lambda p: abs(now[str(p["id"])]))
        melted.append(str(worst["id"]))
        left = [{**p, "ohms": None} if p is worst else p for p in left]
    # Nothing flows where only rounding is left.
    tidy = {k: (0.0 if abs(i) < 1e-9 else float(f"{i:.12g}")) for k, i in now.items()}
    return {"parts": parts, "melted": melted, "currents": tidy}
