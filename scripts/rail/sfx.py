"""Synthesize the music bed and sound effects for RailExplainer.

Everything here is generated from scratch, so there is nothing to license.
Shares its building blocks with scripts/cnc/sfx.py:

    python scripts/rail/sfx.py
"""
import importlib.util
import pathlib
import sys

import numpy as np

sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve()
spec = importlib.util.spec_from_file_location("cnc_sfx", HERE.parents[1] / "cnc/sfx.py")
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
base.OUT = HERE.parents[2] / "public/rail/sfx"
base.rng = np.random.default_rng(21)
SR, band, convolve, fade, save, t_of = base.SR, base.band, base.convolve, base.fade, base.save, base.t_of


def noise(n):
    return base.rng.standard_normal(n)


def put(track, x, at, gain=1.0):
    i = int(at * SR)
    if 0 <= i < track.shape[-1]:
        x = x[: track.shape[-1] - i]
        track[..., i:i + len(x)] += x * gain


def metal(freqs, decay, sec, thump=0.0):
    """Struck metal: a few partials that do not line up, plus a short knock."""
    t = t_of(sec)
    x = sum(np.sin(2 * np.pi * f * t + i) * np.exp(-t * decay * (1 + 0.5 * i)) / (1 + 0.6 * i) for i, f in enumerate(freqs))
    x = x + thump * np.sin(2 * np.pi * np.cumsum(70 + 120 * np.exp(-t * 40)) / SR) * np.exp(-t * 16)
    x = x + 0.5 * band(noise(len(t)), 800, 5000) * np.exp(-t * 160)
    return fade(x, 0.001, 0.05)


# ------------------------------------------------------------------ train

def roll(sec, speed):
    """Wheels on rail. `speed` is 0..1 over time; joints pass at that pace."""
    t = t_of(sec)
    v = np.clip(speed(t), 0, 1)
    way = np.cumsum(v) / SR
    out = band(noise(len(t)), 45, 210) * 7 * v ** 0.8 + band(noise(len(t)), 900, 3200) * 0.55 * v ** 1.6
    out = np.stack([out, np.roll(out, 601)])
    clack = metal([310, 742, 1210], 34, 0.3, 1.6)
    for k in range(40):
        # Two axles per truck, one joint after the other.
        for lag, g in ((0.0, 1.0), (0.17, 0.8)):
            hit = np.searchsorted(way, 0.35 + k * 0.62 + lag)
            if hit < len(t):
                pan = 0.5 + 0.2 * np.sin(k * 1.9)
                strength = g * (0.35 + 0.65 * v[hit])
                put(out[0], clack, hit / SR, 0.75 * strength * (1 - pan) * 2)
                put(out[1], clack, hit / SR, 0.75 * strength * pan * 2)
    return out


def arrive(stop=118 / 30, brake=74 / 30):
    """Same curve as trainX in src/rail/story.ts: steady, then braking to a stop."""
    x = roll(stop + 0.4, lambda t: np.minimum(1, (stop - t) / brake))
    t = t_of(stop + 0.4)
    rub = band(noise(len(t)), 1900, 2500) * np.exp(-((t - (stop - 0.5)) / 0.42) ** 2) * 0.9
    return fade(x + rub, 0.05, 0.3)


def leave(sec=7.0):
    return fade(roll(sec, lambda t: np.minimum(1, t / 4) * 0.9), 0.05, 0.4)


# ---------------------------------------------------------------- effects

def hiss(sec=1.3):
    t = t_of(sec)
    return fade(band(noise(len(t)), 1800, 8000) * np.minimum(1, t / 0.03) * np.exp(-t * 3.6), 0.004, 0.3)


def air(sec=7.0):
    t = t_of(sec)
    a = band(noise(len(t)), 500, 2600) * (0.85 + 6 * band(noise(len(t)), 0.3, 2.5))
    return fade(np.stack([a, np.roll(a, 887)]), 0.2, 0.4)


def scan(sec=2.2):
    t = t_of(sec)
    u = t / sec
    f = 330 * 2 ** (1.6 * u)
    tone = sum(np.sin(2 * np.pi * np.cumsum(f * m) / SR) / m for m in (1, 1.5, 2.01))
    shimmer = band(noise(len(t)), 3000, 9000) * 1.6
    env = np.sin(np.pi * u ** 0.8) ** 1.5
    return fade((tone * 0.5 + shimmer) * env, 0.02, 0.2)


def slide(sec=1.25):
    """A pin sliding home: soft scrape, then a small solid seat."""
    t = t_of(sec)
    u = np.clip(t / 0.95, 0, 1)
    x = band(noise(len(t)), 1200, 4200) * np.sin(np.pi * u) ** 1.3 * 0.8
    put(x, metal([520, 1380], 26, 0.28, 1.2), 0.98, 0.6)
    return fade(x, 0.01, 0.05)


def lathe(sec=16.0):
    """Turning: no teeth, so a steady peel over a low hum."""
    t = t_of(sec)
    wob = 1 + 0.006 * np.sin(2 * np.pi * 0.5 * t)
    ph = 2 * np.pi * np.cumsum(92 * wob) / SR
    hum = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph + 1)
    peel = band(noise(len(t)), 1700, 5600) * (1 + 7 * band(noise(len(t)), 0.4, 3))
    return fade(np.stack([hum * 0.3 + peel * 2.2, hum * 0.3 + np.roll(peel, 409) * 2.2]), 0.08, 0.3)


# ------------------------------------------------------------------ music

BPM = 104
BEAT = 60 / BPM


def pluck(freq, sec=1.5):
    t = t_of(sec)
    x = sum(np.sin(2 * np.pi * freq * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (2.2 + 1.5 * k)) * abs(np.sin(np.pi * k * 0.21)) / k for k in range(1, 9))
    return fade(x, 0.002, 0.1)


def bed(bars=56):
    """Fingerpicked strings over a brushed train beat, 104 bpm in G."""
    total = int((bars * 4 * BEAT + 2) * SR)
    dry = np.zeros((2, total))
    wet = np.zeros((2, total))

    def hz(m):
        return 440 * 2 ** ((m - 69) / 12)

    cache = {}

    def note(m):
        if m not in cache:
            cache[m] = pluck(hz(m))
        return cache[m]

    def add(x, at, gain, pan=0.0, send=0.3):
        i = int(at * SR)
        x = x[: max(0, total - i)]
        g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)])[:, None]
        dry[:, i:i + len(x)] += x * gain * g
        wet[:, i:i + len(x)] += x * gain * send * g

    # G, Em7, Cadd9, D (thumb notes, then the three upper strings)
    chords = [((43, 50), (59, 62, 67)), ((40, 47), (59, 62, 67)), ((48, 43), (60, 62, 67)), ((50, 45), (57, 62, 66))]
    order = [2, None, 1, 0, None, 2, 1, 0]
    bt = t_of(0.075)
    brush = [band(noise(len(bt)), 1800, 7500) * np.exp(-bt * 46) for _ in range(6)]
    kt = t_of(0.3)
    kick = np.sin(2 * np.pi * np.cumsum(50 + 60 * np.exp(-kt * 40)) / SR) * np.exp(-kt * 14)
    for b in range(bars):
        t0 = b * 4 * BEAT
        thumb, upper = chords[(b // 2) % 4]
        for q in range(4):
            add(note(thumb[q % 2]), t0 + q * BEAT, 0.16 if q % 2 == 0 else 0.12, -0.1, 0.15)
        for i, k in enumerate(order):
            if k is None:
                continue
            m = upper[k] + (12 if i == 0 and b % 2 else 0)
            add(note(m), t0 + (i + 0.02 * (i % 2)) * BEAT / 2, 0.1 if i % 4 == 0 else 0.075, 0.4 if i % 2 else -0.35, 0.5)
        if b % 2 == 0:
            t = t_of(8 * BEAT + 1)
            env = np.minimum(1, t / 1.4) * np.minimum(1, (t[-1] - t) / 1.2)
            for i, m in enumerate(upper):
                x = sum(np.sin(2 * np.pi * hz(m) * d * t + i) for d in (0.997, 1.003))
                add(x * env, t0, 0.02, (i - 1) * 0.6, 0.6)
        if b >= 2 and b % 16 != 15:
            for s in range(16):
                accent = 1.0 if s in (4, 12) else 0.62 if s % 4 == 2 else 0.34
                add(brush[(s * 5 + b) % 6], t0 + (s + (0.08 if s % 2 else 0)) * BEAT / 4, 0.085 * accent, 0.15, 0.12)
            for q in (0, 2):
                add(kick, t0 + q * BEAT, 0.26, 0, 0.02)
    ht = t_of(1.3)
    room = np.stack([band(noise(len(ht)), 250, 5200) * np.exp(-ht * 5) for _ in range(2)])
    room /= np.sqrt(np.sum(room ** 2, axis=1, keepdims=True))
    rev = np.stack([convolve(wet[c], room[c])[:total] for c in range(2)])
    return fade(dry + rev * 0.9, 0.02, 2.0)


if __name__ == "__main__":
    base.OUT.mkdir(parents=True, exist_ok=True)
    save("arrive", arrive(), 0.8)
    save("leave", leave(), 0.8)
    save("hiss", hiss(), 0.6)
    save("air", air(), 0.6)
    save("scan", scan(), 0.5)
    save("lathe", lathe(), 0.7)
    save("thud", metal([196, 463, 871, 1490], 15, 0.7, 2.4), 0.8)
    save("knock", metal([640, 1530, 2470], 30, 0.25, 0.9), 0.7)
    save("clink", metal([1180, 2630, 4120], 17, 0.4), 0.6)
    save("slide", slide(), 0.7)
    save("bed", bed(), 0.85)
    save("leave-long", leave(18.0), 0.8)
