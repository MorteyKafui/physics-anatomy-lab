"""Waves in a ripple tank, independent of packages/physics.

The TypeScript finds the length of the waves from ω² = (g k + σk³/ρ) tanh kh, and the waves round a
barrier or a wall from integral equations solved with cosines at Chebyshev points. None of that is
here:

- the water column is integrated from the floor up, and k is where its top moves as gravity and the
  water's skin make it; the rubbing on the floor is the heat made in the layer next to it, added up;
- one gap, and one flat wall, are solved exactly by separating the variables of an ellipse: Mathieu
  functions, from the eigenvalues of their own recurrence and series of Bessel products;
- a pair of gaps, and an arc, are cut into short panels on which the unknown is a straight line, put
  through the weak form, and taken to the limit of no length by Richardson's rule;
- at the edge of shallower water the two sides are matched as a pair of equations.
"""

import math
from collections.abc import Callable
from functools import cache

import numpy as np
from numpy.typing import NDArray
from scipy import special
from scipy.integrate import quad, solve_ivp
from scipy.optimize import brentq

G = 9.80665
DENSITY = 998.2
TENSION = 0.0728
VISCOSITY = 1.004e-6

Field = Callable[[float, float], complex]


def _column(k: float, depth: float) -> tuple[float, float]:
    """The potential and its slope at the top, for 1 at a floor nothing goes through."""
    run = solve_ivp(
        lambda _z, y: [y[1], k * k * y[0]],
        (0, depth),
        [1.0, 0.0],
        method="DOP853",
        rtol=1e-12,
        atol=1e-14,
    )
    return float(run.y[0][-1]), float(run.y[1][-1])


def frequency_of(k: float, depth: float) -> float:
    """Hz: the top's height changes as the slope there, and pushes back by weight and skin."""
    top, slope = _column(k, depth)
    return math.sqrt((G + TENSION / DENSITY * k * k) * slope / top) / (2 * math.pi)


@cache
def wave(frequency: float, depth: float) -> dict[str, float]:
    k = float(brentq(lambda x: frequency_of(x, depth) - frequency, 1, 3000, xtol=1e-10))
    omega = 2 * math.pi * frequency
    h = 1e-3 * k
    group = 2 * math.pi * (frequency_of(k + h, depth) - frequency_of(k - h, depth)) / (2 * h)
    # A wave 1 high: how fast the water would slide on the floor, and the heat its layer makes.
    top, slope = _column(k, depth)
    slides = omega * k / slope
    layer = math.sqrt(2 * VISCOSITY / omega)
    # In the layer the speed is Re[u (1 - e^((i-1)z/δ)) e^(-iωt)], so its shear is √2 u/δ e^(-z/δ).
    rubbed, _ = quad(lambda z: (slides / layer) ** 2 * math.exp(-2 * z / layer), 0, 40 * layer)
    # The rest of the water: twice the viscosity times the mean square stretching.
    energy = 0.5 * omega**2 * top / slope
    inner = 2 * VISCOSITY * k * k
    return {
        "k": k,
        "speed": omega / k,
        "group": group,
        "fade": (inner + VISCOSITY * rubbed / (2 * energy)) / group,
    }


def ring(k: float, r: NDArray[np.float64] | float) -> NDArray[np.complex128]:
    return special.hankel1(0, k * np.asarray(r))


# ---------- one gap, one flat wall: Mathieu functions ----------
#
# SciPy has these, but numbers some wrongly: its mathieu_b(14, 62.84) is that of order 12, so one
# term of a sum would be counted twice. They are built here from their Fourier series: the coefficients
# are eigenvectors (Abramowitz and Stegun 20.2), and the radial functions are sums of
# products of Bessel functions (DLMF 28.24).


class Mathieu:
    """The even (ce, Mc) or odd (se, Ms) functions of one q, all their orders at once."""

    def __init__(self, q: float, even: bool, size: int = 60) -> None:
        self.h = math.sqrt(q)
        self.even = even
        # Orders of the cosines or sines, by whether the order is even: 0, 2, 4 … or 1, 3, 5 …
        self.waves, self.shares = [], []
        for odd in (0, 1):
            n = 2 * np.arange(size) + odd + (2 if not even and not odd else 0)
            m = np.diag(n.astype(float) ** 2) + q * (np.eye(size, k=1) + np.eye(size, k=-1))
            if even and not odd:
                m[0, 1] = m[1, 0] = math.sqrt(2) * q
            if odd:
                m[0, 0] += q if even else -q
            vectors = np.linalg.eigh(m)[1].T
            if even and not odd:
                vectors[:, 0] /= math.sqrt(2)
            self.waves.append(n)
            self.shares.append(vectors)

    def _pick(self, order: int) -> tuple[NDArray, NDArray, int]:
        odd = order % 2
        n = order // 2 - (1 if not self.even and not odd else 0)
        return self.waves[odd], self.shares[odd][n], n

    def angular(self, order: int, v: NDArray | float) -> NDArray:
        n, share, _ = self._pick(order)
        turned = np.multiply.outer(np.asarray(v, dtype=float), n)
        return (np.cos(turned) if self.even else np.sin(turned)) @ share

    def outgoing(self, order: int, u: float) -> tuple[complex, complex]:
        """The radial function of waves that go out, to within a constant, and its slope."""
        _, share, _ = self._pick(order)
        s = int(np.argmax(np.abs(share)))
        extra = order % 2 + (2 if not self.even and order % 2 == 0 else 0)
        n = np.arange(len(share))
        small, large = self.h * math.exp(-u), self.h * math.exp(u)
        sign = 1 if self.even else -1
        orders = (n - s, n + s + extra)
        keep = (np.abs(share) > 1e-17) & (n < 45)
        total = slope = 0j
        for a, b, by in ((orders[0], orders[1], 1), (orders[1], orders[0], sign)):
            weight = np.where(keep, by * (-1.0) ** n * share, 0)[keep]
            j, dj = special.jv(a[keep], small), special.jvp(a[keep], small)
            z, dz = special.hankel1(b[keep], large), special.h1vp(b[keep], large)
            total += np.sum(weight * j * z)
            slope += np.sum(weight * (j * dz * large - dj * z * small))
        return complex(total), complex(slope)


def _elliptic(half: float, along: float, off: float) -> tuple[float, float]:
    """u and v (radians) of a place: along = half cosh u cos v, off = half sinh u sin v."""
    w = np.arccosh(complex(along, off) / half)
    u, v = float(w.real), float(w.imag)
    return (u, v) if u >= 0 else (-u, -v)


def _angles(count: int) -> NDArray[np.float64]:
    return (np.arange(count) + 0.5) * math.pi / count


def gap(
    k: float, half: float, comes: Callable[[NDArray[np.float64]], NDArray], terms: int
) -> Field:
    """Beyond a hard barrier with one gap of 2 half: the wave that comes is known along the gap."""
    f = Mathieu((k * half / 2) ** 2, even=True)
    v = _angles(400)
    given = comes(half * np.cos(v))
    out = []
    for m in range(terms):
        shape = f.angular(m, v)
        out.append(np.sum(given * shape) / np.sum(shape**2) / f.outgoing(m, 0)[0])

    def at(along: float, off: float) -> complex:
        u, a = _elliptic(half, along, abs(off))
        return complex(
            sum(size * f.outgoing(m, u)[0] * f.angular(m, a) for m, size in enumerate(out))
        )

    return at


def flat_wall(
    k: float, half: float, slope: Callable[[NDArray[np.float64]], NDArray], terms: int
) -> Field:
    """What a flat hard wall adds; `slope` is how the wave that comes slopes across it, along it."""
    f = Mathieu((k * half / 2) ** 2, even=False)
    v = _angles(400)
    given = -half * np.sin(v) * slope(half * np.cos(v))
    out = []
    for m in range(1, terms + 1):
        shape = f.angular(m, v)
        out.append(np.sum(given * shape) / np.sum(shape**2) / f.outgoing(m, 0)[1])

    def at(along: float, off: float) -> complex:
        u, a = _elliptic(half, along, off)
        return complex(
            sum(size * f.outgoing(m, u)[0] * f.angular(m, a) for m, size in enumerate(out, start=1))
        )

    return at


# ---------- any gaps, any arc: panels ----------

_GAUSS, _WEIGHT = np.polynomial.legendre.leggauss(8)


def _panels(half: float, count: int) -> tuple[NDArray, NDArray, NDArray]:
    """Ends along a curve, closer at its tips; Gauss points on each panel, and their weights."""
    ends = half * np.cos(np.linspace(math.pi, 0, count + 1))
    middle, reach = (ends[1:] + ends[:-1]) / 2, np.diff(ends) / 2
    return ends, middle[:, None] + reach[:, None] * _GAUSS, reach[:, None] * _WEIGHT


def _log_square(size: float) -> NDArray:
    """∫∫ ln|s-s'| over one panel twice, with each pair of its two straight-line shapes."""
    # For shapes 1-x and x on (0,1): ∫∫ ln|x-y| = -3/2, and with x y, -7/16 (by hand).
    both, mixed = -7 / 16, -3 / 4 + 7 / 16
    base = np.array([[both, mixed], [mixed, both]])
    return size * size * (base + math.log(size) * np.full((2, 2), 0.25))


def _green(k: float, r: NDArray) -> NDArray:
    return 0.25j * special.hankel1(0, k * r)


def _matrix(
    k: float, at: NDArray, along: NDArray, weight: NDArray, sizes: NDArray, curve: NDArray
) -> NDArray:
    """∫∫ G φᵢ φⱼ panel by panel, for the two straight-line shapes on each: (p, q, 2, 2)."""
    count = len(sizes)
    shapes = np.stack([(1 - _GAUSS) / 2, (1 + _GAUSS) / 2])
    p = at.reshape(-1, 2)
    r = np.hypot(p[:, None, 0] - p[None, :, 0], p[:, None, 1] - p[None, :, 1])
    s = along.reshape(-1)
    apart = np.abs(s[:, None] - s[None, :])
    same = np.repeat(curve, len(_GAUSS))
    # Panels far from each other need no help: the logarithm is smooth there.
    turn = np.repeat(np.arange(count), len(_GAUSS))
    one = (same[:, None] == same[None, :]) & (np.abs(turn[:, None] - turn[None, :]) <= 3)
    with np.errstate(divide="ignore", invalid="ignore"):
        # The logarithm on one curve is taken out, and put back exactly or by finer steps.
        rest = _green(k, r) + np.where(one, np.log(apart) / (2 * math.pi), 0)
    np.fill_diagonal(rest, 0.25j - (math.log(k / 2) + np.euler_gamma) / (2 * math.pi))
    w = weight.reshape(-1)
    n = len(_GAUSS)
    # J0 times the log is not smooth either, but its first missing piece is r² ln r, and small.
    cut = (rest * w[:, None] * w[None, :]).reshape(count, n, count, n)
    out = np.einsum("ai,piqj,bj->pqab", shapes, cut, shapes)
    fine, fine_w = np.polynomial.legendre.leggauss(24)
    fine_shapes = np.stack([(1 - fine) / 2, (1 + fine) / 2])
    middles, reach = along.mean(axis=1), sizes / 2
    # A panel's middle by its Gauss points' mean is its middle: they are symmetrical.
    points = middles[:, None] + reach[:, None] * fine
    weights = reach[:, None] * fine_w
    for i in range(count):
        for j in range(max(0, i - 3), min(count, i + 4)):
            if curve[i] != curve[j]:
                continue
            if i == j:
                square = _log_square(sizes[i])
            else:
                gapped = np.abs(points[i][:, None] - points[j][None, :])
                square = np.einsum(
                    "ai,ij,bj->ab",
                    fine_shapes * weights[i],
                    np.log(gapped),
                    fine_shapes * weights[j],
                )
            out[i, j] -= square / (2 * math.pi)
    return out


def _gaps_once(
    k: float,
    gaps: list[tuple[float, float]],
    comes: Callable[[NDArray], NDArray],
    places: list[tuple[float, float]],
    count: int,
) -> NDArray:
    ends, along, weight, curve = [], [], [], []
    for n, (low, high) in enumerate(gaps):
        e, a, w = _panels((high - low) / 2, count)
        ends.append(np.diff(e))
        along.append(a + (low + high) / 2)
        weight.append(w)
        curve += [n] * count
    s, w, sizes = np.vstack(along), np.vstack(weight), np.concatenate(ends)
    at = np.stack([np.zeros_like(s), s], axis=-1)
    m = _matrix(k, at, s, w, sizes, np.array(curve))
    # The flow is one number on each panel: the two shapes together.
    flow = np.linalg.solve(-2 * m.sum(axis=(2, 3)), (comes(s) * w).sum(axis=1))
    out = []
    for off, y in places:
        out.append(np.sum(-2 * _green(k, np.hypot(off, y - s)) * w * flow[:, None]))
    return np.array(out)


def _arc(
    middle: tuple[float, float], faces: float, bend: float, s: NDArray
) -> tuple[NDArray, NDArray]:
    """Places along an arc and the way each looks, by adding up the arc's own direction."""
    turn = faces + bend * s
    if bend == 0:
        x, y = s * math.sin(faces), -s * math.cos(faces)
    else:
        x = (math.cos(faces) - np.cos(turn)) / bend
        y = (math.sin(faces) - np.sin(turn)) / bend
    at = np.stack([middle[0] + x, middle[1] + y], axis=-1)
    return at, np.stack([np.cos(turn), np.sin(turn)], axis=-1)


def _wall_once(
    k: float,
    wall: tuple[tuple[float, float], float, float, float],
    slope: Callable[[NDArray, NDArray], NDArray],
    places: list[tuple[float, float]],
    count: int,
) -> NDArray:
    middle, half, faces, bend = wall
    ends, s, w = _panels(half, count)
    sizes = np.diff(ends)
    at, looks = _arc(middle, faces, bend, s)
    m = _matrix(k, at, s, w, sizes, np.zeros(count, int))
    # The ways the panels look are nearly the same along one: taken at its middle.
    _, face = _arc(middle, faces, bend, (ends[1:] + ends[:-1]) / 2)
    turned = face @ face.T
    size = count + 1
    a = np.zeros((size, size), complex)
    b = np.zeros(size, complex)
    shapes = np.stack([(1 - _GAUSS) / 2, (1 + _GAUSS) / 2])
    slopes = np.array([-1.0, 1.0])
    across = slope(at.reshape(-1, 2), looks.reshape(-1, 2)).reshape(s.shape)
    each = np.arange(count)
    whole = m.sum(axis=(2, 3)) / np.outer(sizes, sizes)
    for p in range(2):
        b[each + p] += (across * w * shapes[p]).sum(axis=1)
        for q in range(2):
            a[np.ix_(each + p, each + q)] += (
                slopes[p] * slopes[q] * whole - k * k * turned * m[:, :, p, q]
            )
    step = np.zeros(size, complex)
    step[1:-1] = np.linalg.solve(a[1:-1, 1:-1], b[1:-1])
    on = step[:-1, None] * shapes[0] + step[1:, None] * shapes[1]
    out = []
    for place in places:
        away = np.array(place) - at
        r = np.hypot(away[..., 0], away[..., 1])
        facing = (away * looks).sum(axis=-1) / r
        out.append(np.sum(0.25j * k * special.hankel1(1, k * r) * facing * on * w))
    return np.array(out)


def _limit(once: Callable[[int], NDArray], count: int) -> tuple[NDArray, float]:
    """What halving the panels tends to, and how far the last halving moved it."""
    a, b, c = once(count), once(2 * count), once(4 * count)
    one, two = b + (b - a) / 3, c + (c - b) / 3
    return two, float(np.max(np.abs(two - one)))


def gaps(
    k: float,
    openings: list[tuple[float, float]],
    comes: Callable[[NDArray], NDArray],
    places: list[tuple[float, float]],
    count: int = 24,
) -> tuple[NDArray, float]:
    return _limit(lambda n: _gaps_once(k, openings, comes, places, n), count)


def wall(
    k: float,
    shape: tuple[tuple[float, float], float, float, float],
    slope: Callable[[NDArray, NDArray], NDArray],
    places: list[tuple[float, float]],
    count: int = 40,
) -> tuple[NDArray, float]:
    return _limit(lambda n: _wall_once(k, shape, slope, places, n), count)


# ---------- the edge of shallower water ----------


def over_edge(frequency: float, depth: float, shallow: float, angle: float) -> dict[str, float]:
    """The heights that go on and come back, and the way they go, by matching both sides."""
    one, two = wave(frequency, depth), wave(frequency, shallow)
    out = float(
        brentq(lambda a: two["k"] * math.sin(a) - one["k"] * math.sin(angle), 0, math.pi / 2)
    )
    omega = 2 * math.pi * frequency

    def carries(w: dict[str, float], h: float, a: float) -> float:
        top, slope = _column(w["k"], h)
        return 0.5 * omega**2 * top / slope * w["group"] * math.cos(a)

    e1, e2 = carries(one, depth, angle), carries(two, shallow, out)
    # The heights meet: 1 + back = on. What is carried does too: e1 (1 - back) = e2 on.
    on, back = np.linalg.solve(np.array([[1.0, -1.0], [e2, e1]]), np.array([1.0, e1]))
    return {"out": out, "on": float(on), "back": float(back)}


# ---------- whole tanks, as packages/physics takes them ----------

_BAR = {"kind": "bar", "x": -0.155}
_PLACES = [(-0.06, 0.03), (0.02, -0.01), (0.06, 0.045), (0.12, -0.08), (0.15, 0.0)]


def _coming(source: dict, k: float) -> tuple[Callable, Callable]:
    """The wave that comes at places (n, 2), and its slope along the ways (n, 2)."""
    if source["kind"] == "bar":
        return (
            lambda at: np.exp(1j * k * (at[:, 0] - source["x"])),
            lambda at, way: 1j * k * way[:, 0] * np.exp(1j * k * (at[:, 0] - source["x"])),
        )
    size = math.sqrt(math.pi * k * 0.01 / 2)

    def comes(at: NDArray) -> NDArray:
        return sum(size * ring(k, np.hypot(*(at - np.array(d)).T)) for d in source["at"])

    def slope(at: NDArray, way: NDArray) -> NDArray:
        total = 0
        for d in source["at"]:
            away = at - np.array(d)
            r = np.hypot(*away.T)
            total = total - size * k * special.hankel1(1, k * r) * (away * way).sum(axis=1) / r
        return total

    return comes, slope


def _tank(frequency: float, source: dict, thing: dict) -> list[complex]:
    k = wave(frequency, 0.008)["k"]
    comes, slope = _coming(source, k)
    places = np.array(_PLACES)
    if thing["kind"] == "barrier":
        x = thing["x"]
        openings = [(g["from"], g["to"]) for g in thing["gaps"]]

        def along(y: NDArray) -> NDArray:
            y = np.asarray(y)
            flat = y.reshape(-1)
            return comes(np.stack([np.full_like(flat, x), flat], axis=-1)).reshape(y.shape)

        off = [(abs(px - x), py) for px, py in _PLACES]
        if len(openings) == 1:
            low, high = openings[0]
            middle, half = (low + high) / 2, (high - low) / 2
            at = gap(k, half, lambda y: along(y + middle), int(k * half) + 12)
            sent = [at(py - middle, px) for px, py in off]
        else:
            sent = list(gaps(k, openings, along, off)[0])
        mirrored = np.stack([2 * x - places[:, 0], places[:, 1]], axis=-1)
        whole = comes(places) + comes(mirrored)
        return [
            s if px > x else complex(w) - s
            for s, w, (px, _) in zip(sent, whole, _PLACES, strict=True)
        ]
    middle, half, faces, bend = thing["middle"], thing["half"], thing["faces"], thing["bend"]
    if bend == 0:
        way = np.array([math.sin(faces), -math.cos(faces)])
        looks = np.array([math.cos(faces), math.sin(faces)])

        def across(s: NDArray) -> NDArray:
            at = np.array(middle) + s[:, None] * way
            return slope(at, np.tile(looks, (len(s), 1)))

        at = flat_wall(k, half, across, int(k * half) + 14)
        local = places - np.array(middle)
        added = [at(float(p @ way), float(p @ looks)) for p in local]
    else:
        added = list(wall(k, (tuple(middle), half, faces, bend), slope, _PLACES)[0])
    return [complex(c) + a for c, a in zip(comes(places), added, strict=True)]


def tanks() -> list[dict]:
    pair = {"kind": "dippers", "at": [[-0.15, 0.03], [-0.15, -0.03]]}
    one = {"kind": "dippers", "at": [[-0.12, 0.02]]}
    cases = [
        (f, source, {"kind": "barrier", "x": -0.03, "gaps": openings})
        for f in (6, 12, 20)
        for source, openings in (
            (_BAR, [{"from": -0.005, "to": 0.005}]),
            (_BAR, [{"from": -0.02, "to": 0.02}]),
            (one, [{"from": 0.0, "to": 0.03}]),
            (_BAR, [{"from": -0.03, "to": -0.02}, {"from": 0.02, "to": 0.03}]),
        )
    ]
    cases += [
        (f, source, {"kind": "wall", "middle": [0.08, 0], "half": h, "faces": turn, "bend": bend})
        for f in (6, 12, 20)
        for source, h, turn, bend in (
            (_BAR, 0.03, math.pi, 0),
            (_BAR, 0.05, math.pi - 0.6, 0),
            (pair, 0.05, math.pi + 0.3, 0),
            (_BAR, 0.06, math.pi, 1 / 0.12),
            (_BAR, 0.06, math.pi, -1 / 0.12),
            (one, 0.06, math.pi, 1 / 0.2),
        )
    ]
    out = []
    for frequency, source, thing in cases:
        # As far as two halvings of the panels agree, so that it is the same on every computer.
        heights = _tank(frequency, source, thing)
        out.append(
            {
                "frequency": frequency,
                "depth": 0.008,
                "from": source,
                "thing": thing,
                "places": [list(p) for p in _PLACES],
                "heights": [[round(h.real, 4), round(h.imag, 4)] for h in heights],
            }
        )
    return out
