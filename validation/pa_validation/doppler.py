"""A siren that goes past a listener, independent of packages/physics.

The TypeScript has a formula for the pitch. Here there is none: the siren sends out one crest after
another, each spreads at the speed of sound from where the siren was, and the pitch heard is how
often they arrive. SI units.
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
) -> dict[str, float]:
    """The pitch at the listener at one moment, and how long the sound heard then has travelled."""
    # Crests sent from well before that moment, up to it.
    reach = (abs(start) + abs(along) + abs(speed) * seconds + aside + 10) / (sound - abs(speed))
    sent = np.arange(np.floor((seconds - 2 * reach) * pitch), seconds * pitch) / pitch
    place = start + speed * sent
    arrives = sent + np.hypot(along - place, aside) / sound
    # Crests from a siren slower than sound arrive in the order they were sent.
    between = (arrives[1:] + arrives[:-1]) / 2
    heard = np.interp(seconds, between, 1 / np.diff(arrives))
    left = np.interp(seconds, arrives, sent)
    return {"heard": float(heard), "ago": float(seconds - left)}
