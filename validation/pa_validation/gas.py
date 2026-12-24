"""Air squeezed in a syringe, independent of packages/physics.

The TypeScript splits conduction into Bessel modes of a uniform cylinder. Here the gas is cut into
round shells that each keep their own molecules. The pressure is the same in all of them; each
shell is warmed by the rise in pressure and exchanges heat with its neighbours, and its radius
follows from its temperature. Nothing is assumed about how small the warming is. SI units.
"""

import numpy as np
from scipy.constants import N_A, k
from scipy.integrate import quad, solve_ivp

R = N_A * k
GAMMA = 1.4
CONDUCTIVITY = 0.026


def pressure(moles: float, kelvin: float, volume: float) -> float:
    """From the molecules: a third of their number density times twice their kinetic energy."""
    return moles * N_A / volume * k * kelvin


def average_speed(kelvin: float, molar_mass: float = 0.0289647) -> float:
    """The mean of the Maxwell-Boltzmann distribution, by quadrature."""
    a = np.sqrt(R * kelvin / molar_mass)

    def weighted(x: float) -> float:
        return x**3 * np.sqrt(2 / np.pi) * np.exp(-x * x / 2)

    return float(a * quad(weighted, 0, 40, epsabs=0, epsrel=1e-12)[0])


def squeeze(
    moles: float,
    wall: float,
    radius: float,
    v0: float,
    v1: float,
    seconds: float,
    shells: int = 60,
    gamma: float = GAMMA,
    conductivity: float = CONDUCTIVITY,
) -> dict[str, float]:
    # Shells thinner towards the wall, where the temperature changes fastest.
    edge = radius * (1 - (1 - np.linspace(0, 1, shells + 1)) ** 1.5)
    n = moles * np.diff(edge**2) / radius**2
    cp = R * gamma / (gamma - 1)
    rate = (v1 - v0) / seconds

    def slope(t: float, temp: np.ndarray) -> np.ndarray:
        v = v0 + rate * t
        length = v / (np.pi * radius**2)
        p = R * float(np.sum(n * temp)) / v
        outer = np.sqrt(np.cumsum(n * R * temp / p) / (np.pi * length))
        inner = np.concatenate(([0.0], outer[:-1]))
        mid = np.sqrt((inner**2 + outer**2) / 2)
        area = 2 * np.pi * outer * length
        gap = np.append(np.diff(mid), radius - mid[-1])
        flow = conductivity * area * (np.append(temp[1:], wall) - temp) / gap
        heat = flow - np.concatenate(([0.0], flow[:-1]))
        # The sum of n cp dT = V_shell dp + heat, with p V = R sum(n T), fixes dp/dt.
        dp = (R * float(np.sum(heat)) / cp - p * rate) / (v - R * v / cp)
        return (n * R * temp / p * dp + heat) / (n * cp)

    out = solve_ivp(slope, (0, seconds), np.full(shells, wall), method="BDF", rtol=1e-8, atol=1e-7)
    temp = float(np.sum(n * out.y[:, -1]) / moles)
    return {"temperature": temp, "pressure": moles * R * temp / v1}
