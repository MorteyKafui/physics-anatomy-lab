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
