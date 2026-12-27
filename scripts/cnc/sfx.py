"""Synthesize the music bed and sound effects for CncExplainer.

Everything here is generated from scratch, so there is nothing to license.
Needs numpy and ffmpeg:

    python scripts/cnc/sfx.py
"""
import pathlib
import subprocess

import numpy as np

SR = 44100
OUT = pathlib.Path(__file__).resolve().parents[2] / "public/cnc/sfx"
rng = np.random.default_rng(7)


def t_of(sec):
    return np.arange(int(sec * SR)) / SR


def band(x, lo, hi):
    """Band-pass with soft edges, in the frequency domain."""
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(np.fft.rfft(x) * g, n)


def convolve(x, h):
    n = len(x) + len(h) - 1
    m = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, m) * np.fft.rfft(h, m), m)[:n]


def save(name, x, peak=0.8, kbps=160):
    x = np.atleast_2d(x)
    if x.shape[0] == 1:
        x = np.repeat(x, 2, axis=0)
    x = x / np.max(np.abs(x)) * peak
    pcm = (x.T * 32767).astype("<i2").tobytes()
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
         "-b:a", f"{kbps}k", str(OUT / f"{name}.mp3")],
        input=pcm, check=True,
    )
    print(name, round(x.shape[1] / SR, 2), "s")


def fade(x, a=0.01, b=0.05):
    n, k = int(a * SR), int(b * SR)
    x = x.copy()
    x[..., :n] *= np.linspace(0, 1, n)
    x[..., -k:] *= np.linspace(1, 0, k) ** 2
    return x


# ---------------------------------------------------------------- effects

def servo(base, sec=1.5):
    """Motor whine that follows a start, cruise, stop speed curve."""
    t = t_of(sec)
    u = t / sec
    speed = np.clip(np.minimum(u / 0.22, (1 - u) / 0.28), 0, 1)
    speed = speed * speed * (3 - 2 * speed)
    ph = 2 * np.pi * np.cumsum(base * (0.35 + 0.65 * speed)) / SR
    x = np.sin(ph) + 0.45 * np.sin(2.01 * ph + 0.4) + 0.22 * np.sin(4.02 * ph) + 0.12 * np.sin(7 * ph)
    rumble = band(rng.standard_normal(len(t)), 90, 420) * 5
    return fade((x * 0.5 + rumble) * speed ** 0.8, 0.02, 0.08)


def cutting(sec=15.0):
    """Spindle hum, tooth passing and the hiss of chips."""
    t = t_of(sec)
    wob = 1 + 0.012 * np.sin(2 * np.pi * 0.7 * t) + 0.008 * np.sin(2 * np.pi * 1.9 * t)
    ph = 2 * np.pi * np.cumsum(133 * wob) / SR
    hum = np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.3 * np.sin(4 * ph + 1) + 0.12 * np.sin(8 * ph)
    n = rng.standard_normal(len(t))
    bite = band(n, 1400, 5200) * (0.55 + 0.45 * np.sin(2 * ph))
    load = 0.75 + 0.25 * band(rng.standard_normal(len(t)), 0.2, 1.6) * 60
    load = np.clip(load, 0.35, 1.2)
    low = band(rng.standard_normal(len(t)), 160, 700) * 2.4
    left = hum * 0.34 + (bite * 2.0 + low * 0.6) * load
    right = hum * 0.34 + (np.roll(bite, 331) * 2.0 + np.roll(low, 517) * 0.6) * load
    return fade(np.stack([left, right]), 0.08, 0.3)


def whoosh(sec=0.8):
    t = t_of(sec)
    u = t / sec
    n = rng.standard_normal(len(t))
    env = np.sin(np.pi * u ** 0.7) ** 2
    lo, mid = band(n, 180, 700), band(n, 700, 2600)
    return fade((lo * 2.2 * (1 - u) + mid * 1.1 * np.sin(np.pi * u)) * env)


def tick(freq=1900, sec=0.07):
    t = t_of(sec)
    return fade(np.sin(2 * np.pi * freq * t) * np.exp(-t * 90) + band(rng.standard_normal(len(t)), 2500, 7000) * np.exp(-t * 220), 0.001, 0.02)


def pop(sec=0.16):
    t = t_of(sec)
    f = 420 + 380 * (1 - np.exp(-t * 45))
    return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30), 0.002, 0.04)


def mallet(freq, sec=1.2, bright=1.0):
    t = t_of(sec)
    x = np.sin(2 * np.pi * freq * t + 1.1 * bright * np.exp(-t * 14) * np.sin(2 * np.pi * freq * 4 * t))
    return x * np.exp(-t * 4.2) * np.minimum(1, t / 0.004)


def chime():
    x = np.zeros(int(1.6 * SR))
    for d, f in [(0, 880.0), (0.09, 1318.5)]:
        m = mallet(f, 1.4, 0.5)
        i = int(d * SR)
        x[i:i + len(m)] += m
    return fade(x, 0.002, 0.3)


def ratchet(sec=0.9):
    """Handwheel detents, slowing down."""
    x = np.zeros(int(sec * SR))
    at = 0.02
    gap = 0.055
    while at < sec - 0.1:
        c = tick(1100, 0.05) * (0.6 + 0.4 * rng.random())
        i = int(at * SR)
        x[i:i + len(c)] += c
        at += gap
        gap *= 1.07
    return fade(x)


# ------------------------------------------------------------------ music

BPM = 96
BEAT = 60 / BPM


def bed(bars=46):
    """Light 96 bpm bed: mallets, warm pad, round bass, soft kick and shaker."""
    total = int((bars * 4 * BEAT + 3) * SR)
    dry = np.zeros((2, total))
    wet = np.zeros((2, total))
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)

    def add(x, at, gain, pan=0.0, send=0.3):
        i = int(at * SR)
        x = x[: max(0, total - i)]
        g = np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)])[:, None]
        dry[:, i:i + len(x)] += x * gain * g
        wet[:, i:i + len(x)] += x * gain * send * g

    # Dmaj9, Bm9, Gmaj9, A6 (bass, pad voicing, mallet notes)
    chords = [
        (38, [57, 61, 64, 66], [74, 78, 81, 76]),
        (35, [57, 61, 62, 66], [74, 78, 81, 73]),
        (31, [57, 59, 62, 66], [71, 74, 78, 81]),
        (33, [55, 59, 61, 64], [73, 76, 78, 71]),
    ]
    pattern = [0, None, 1, 2, None, 3, 1, None]
    kick_t = t_of(0.32)
    kick = np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-kick_t * 38)) / SR) * np.exp(-kick_t * 13)
    shk_t = t_of(0.09)
    for b in range(bars):
        t0 = b * 4 * BEAT
        bass, pad, notes = chords[(b // 2) % 4]
        full = b >= 4 and b % 16 < 14
        if b % 2 == 0:
            t = t_of(8 * BEAT + 1.2)
            env = np.minimum(1, t / 1.1) * np.minimum(1, (t[-1] - t) / 1.3)
            for i, m in enumerate(pad):
                f = hz(m)
                x = sum(np.sin(2 * np.pi * f * d * t + i) for d in (0.997, 1.0, 1.003))
                x = x + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.1 * np.sin(2 * np.pi * 3 * f * t)
                add(x * env, t0, 0.028, (i - 1.5) * 0.4, 0.5)
        for i, p in enumerate(pattern):
            if p is None:
                continue
            m = notes[p] - (0 if (b % 4 < 2 or i) else 12)
            add(mallet(hz(m), 1.0, 0.7), t0 + i * BEAT / 2, 0.075 * (1 if i % 4 == 0 else 0.72), 0.45 * (-1) ** i, 0.55)
        if b >= 2:
            for q, ln in ((0, 1.4), (1.5, 0.45), (2, 1.6)):
                t = t_of(ln * BEAT)
                f = hz(bass + (12 if q == 1.5 else 0) + 12)
                x = np.tanh(1.3 * np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t))
                add(fade(x, 0.008, 0.09), t0 + q * BEAT, 0.13, 0, 0.02)
        if full:
            for q in (0, 2):
                add(kick, t0 + q * BEAT, 0.34, 0, 0.02)
            for q in range(8):
                x = band(rng.standard_normal(len(shk_t)), 5000, 11000) * np.exp(-shk_t * (42 if q % 2 else 70))
                add(x, t0 + q * BEAT / 2, 0.055 if q % 2 else 0.03, 0.25, 0.1)
    # Small bright room.
    ht = t_of(1.5)
    room = np.stack([band(rng.standard_normal(len(ht)), 250, 5200) * np.exp(-ht * 4.6) for _ in range(2)])
    room /= np.sqrt(np.sum(room ** 2, axis=1, keepdims=True))
    rev = np.stack([convolve(wet[c], room[c])[:total] for c in range(2)])
    mix = dry + rev * 0.9
    return fade(mix, 0.02, 2.5)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    save("servo-x", servo(430), 0.6)
    save("servo-y", servo(360), 0.6)
    save("servo-z", servo(520), 0.6)
    save("cutting", cutting(), 0.7)
    save("whoosh", whoosh(), 0.7)
    save("tick", tick(), 0.6)
    save("pop", pop(), 0.6)
    save("chime", chime(), 0.6)
    save("ratchet", ratchet(), 0.6)
    save("bed", bed(), 0.85)
