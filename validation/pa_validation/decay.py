"""Radioactive decay, independent of packages/physics.

The TypeScript plays decay out in steps and has formulas for the tube. Here the spread of outcomes
comes from the exact binomial distribution, the tube's dead time from arrivals timed one by one, and
its share of the sphere by adding up over its window.
"""

import numpy as np
from scipy.integrate import quad
from scipy.stats import binom


def left_after(nuclei: int, half_life: float, t: float) -> dict[str, float]:
    share = float(np.exp(-np.log(2) * t / half_life))
    law = binom(nuclei, share)
    return {"mean": float(law.mean()), "sd": float(law.std())}


def shown(arriving: float, dead: float, seconds: float = 4000.0, seed: int = 5) -> float:
    """Counts each second from a tube that is blind for `dead` after each one it counts."""
    rng = np.random.default_rng(seed)
    times = np.cumsum(rng.exponential(1 / arriving, int(arriving * seconds)))
    count, free = 0, 0.0
    at = 0
    while at < len(times):
        count += 1
        free = times[at] + dead
        at = int(np.searchsorted(times, free))
    return float(count / times[-1])


def window_share(radius: float, distance: float) -> float:
    def ring(r: float) -> float:
        # A ring of the window, turned away from the source and further off than its middle.
        far = np.hypot(r, distance)
        return 2 * np.pi * r * distance / far / far**2

    return float(quad(ring, 0, radius)[0] / (4 * np.pi))
