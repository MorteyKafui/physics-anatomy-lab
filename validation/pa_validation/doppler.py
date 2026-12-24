"""A siren and a listener, either or both moving, independent of packages/physics.

The TypeScript has a formula for the pitch. Here there is none: the siren sends out one crest after
another, each spreads at the speed of sound from where the siren was until it reaches the listener
wherever they have got to, and the pitch heard is how often they arrive. SI units.
"""

import numpy as np


def run(
    pitch: float,
    speed: float,
    start: float,
    along: float,
    aside: float,
    sound: float,
    seconds: float,
    walks: float = 0.0,
) -> dict[str, float]:
    """The pitch at the listener at one moment, and how long the sound heard then has travelled."""
    # Crests sent from well before that moment, up to it.
    apart = abs(start) + abs(along) + (abs(speed) + abs(walks)) * seconds + aside + 10
    reach = apart / (sound - abs(speed)) + apart / (sound - abs(walks))
    sent = np.arange(np.floor((seconds - 2 * reach) * pitch), seconds * pitch) / pitch
    place = start + speed * sent
    # How long each is on its way: guessed, then mended by where the listener would be by then.
    takes = np.zeros_like(sent)
    for _ in range(400):
        takes = np.hypot(along + walks * (sent + takes) - place, aside) / sound
    arrives = sent + takes
    # Crests from a siren slower than sound arrive in the order they were sent.
    between = (arrives[1:] + arrives[:-1]) / 2
    heard = np.interp(seconds, between, 1 / np.diff(arrives))
    left = np.interp(seconds, arrives, sent)
    return {"heard": float(heard), "ago": float(seconds - left)}


def boom(
    pitch: float, speed: float, start: float, aside: float, sound: float, later: float
) -> dict[str, float]:
    """A siren faster than sound, past a listener at 0 and `aside`: the first arrival, and after it.

    Again no formula: the moment each part of the sound arrives is worked out over a fine grid of
    moments it was sent. The earliest arrival is the boom. `later` seconds after it, sound sent at
    two different moments is arriving, and how fast the sending moment runs gives each one's pitch.
    """

    def arrives(sent: np.ndarray) -> np.ndarray:
        return sent + np.hypot(start + speed * sent, aside) / sound

    # Look widely for the earliest arrival, then closer and closer.
    low, high = (-1000 - start) / speed, (1000 - start) / speed
    for _ in range(12):
        grid = np.linspace(low, high, 2001)
        best = int(np.argmin(arrives(grid)))
        low, high = grid[max(best - 1, 0)], grid[min(best + 1, 2000)]
    first_sent = float((low + high) / 2)
    first = float(arrives(np.array([first_sent]))[0])

    def heard(way: int) -> float:
        # Step away from the boom's own moment until sound sent then arrives at `first + later`.
        near, far = first_sent, first_sent + way
        while arrives(np.array([far]))[0] < first + later:
            far += way
        for _ in range(200):
            middle = (near + far) / 2
            if arrives(np.array([middle]))[0] < first + later:
                near = middle
            else:
                far = middle
        gap = 1e-6
        ends = arrives(np.array([near - gap, near + gap]))
        return float(pitch * 2 * gap / (ends[1] - ends[0]))

    # A pitch below nothing means that what was sent first arrives last: it is backwards.
    return {
        "time": first,
        "past": start + speed * first,
        "from": start + speed * first_sent,
        "after": heard(1),
        "before": heard(-1),
    }
