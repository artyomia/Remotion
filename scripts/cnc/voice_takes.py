"""Cut recorded takes into one file per narration line.

Use this for any voice that reads the script in long takes, human or AI:

    python scripts/cnc/voice_takes.py          # CncExplainer
    python scripts/cnc/voice_takes.py rail     # RailExplainer

<film> below is cnc or rail. takes.json lists, for each file in
scripts/<film>/takes/, the seconds at which a line starts and ends. Extra numbers in between mark sentence starts inside the
line. Silence at both ends is trimmed, so the cuts only need to fall somewhere
in the pause. Writes public/<film>/vo/<id>.mp3 and src/<film>/voice.json, and the
film retimes itself. Needs numpy and ffmpeg.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
FILM = sys.argv[1] if len(sys.argv) > 1 else "cnc"
SRC = ROOT / "scripts" / FILM / "takes"
OUT = ROOT / "public" / FILM / "vo"
SR = 48000
LEVEL = -19.5  # LUFS, one gain per take so the natural dynamics stay


def loudness(path):
    log = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", log)[-1])


def decode(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-af", "highpass=f=70", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def bounds(x, thr=0.006):
    """First and last audible sample, from a 10 ms envelope."""
    n = SR // 100
    env = np.sqrt(np.mean(x[: len(x) // n * n].reshape(-1, n) ** 2, axis=1))
    idx = np.where(env > thr)[0]
    return idx[0] * n, (idx[-1] + 1) * n


takes = json.loads((SRC.parent / "takes.json").read_text())
clips = {}
for name, cuts in takes.items():
    x = decode(SRC / name) * 10 ** ((LEVEL - loudness(SRC / name)) / 20)
    for key, marks in cuts.items():
        off = int(marks[0] * SR)
        seg = x[off : int(marks[-1] * SR)]
        a, b = bounds(seg)
        a, b = max(0, a - int(0.03 * SR)), min(len(seg), b + int(0.09 * SR))
        parts = [0.0]
        for m in marks[1:-1]:
            i = int(m * SR) - off
            parts.append(round(float(i + bounds(seg[i:])[0] - a) / SR, 3))
        y = seg[a:b].copy()
        n, k = int(0.01 * SR), int(0.05 * SR)
        y[:n] *= np.linspace(0, 1, n)
        y[-k:] *= np.linspace(1, 0, k)
        clips[key] = (y, parts)

OUT.mkdir(parents=True, exist_ok=True)
manifest = []
for line in json.loads((SRC.parent / "script.json").read_text()):
    y, parts = clips[line["id"]]
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
         "-b:a", "160k", str(OUT / f"{line['id']}.mp3")],
        input=y.astype("<f4").tobytes(), check=True,
    )
    manifest.append({
        "id": line["id"], "scene": line["scene"], "text": line["text"],
        "seconds": round(len(y) / SR, 3), "parts": parts,
    })
    print(line["id"], manifest[-1]["seconds"], parts, "peak %.2f" % np.max(np.abs(y)))
(ROOT / "src" / FILM / "voice.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
print("total", round(sum(m["seconds"] for m in manifest), 1))
