"""Generate the Vietnamese narration for the CNC explainer.

Free offline voice: Piper, vi_VN-vais1000-medium (dataset licence CC BY 4.0).

    python3 -m venv .venv && .venv/bin/pip install piper-tts numpy scipy
    .venv/bin/python scripts/cnc/voice.py path/to/vi_VN-vais1000-medium.onnx

Writes public/cnc/vo/<id>.mp3 and src/cnc/voice.json (durations in seconds).
To use another voice, replace the mp3 files, update the durations in
voice.json, and the whole film retimes itself.
"""
import json
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from piper_tts import PiperVoice, SynthesisConfig
from scipy.signal import butter, sosfilt

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/cnc/vo"
OUT.mkdir(parents=True, exist_ok=True)

voice = PiperVoice.load(sys.argv[1])
lines = json.loads((ROOT / "scripts/cnc/script.json").read_text())
cfg = SynthesisConfig(length_scale=1.2, noise_scale=0.5, noise_w_scale=0.4)
sr = voice.config.sample_rate


def trim(x, thr=0.012, pad=0.04):
    idx = np.where(np.abs(x) > thr)[0]
    a = max(0, idx[0] - int(pad * sr))
    b = min(len(x), idx[-1] + int(pad * 2 * sr))
    return x[a:b]


manifest = []
for line in lines:
    text = line.get("say", line["text"])
    chunks = [c.audio_float_array for c in voice.synthesize(text, cfg)]
    x, parts, pos = [], [], 0
    for i, c in enumerate(chunks):
        if i:
            x.append(np.zeros(int(0.22 * sr)))
            pos += len(x[-1])
        parts.append(round(pos / sr, 3))
        x.append(trim(np.asarray(c, dtype=np.float64)))
        pos += len(x[-1])
    x = np.concatenate(x)
    # Rumble cut and a little presence, then level by RMS of the voiced part.
    x = sosfilt(butter(2, 80, "hp", fs=sr, output="sos"), x)
    x = x + 0.18 * sosfilt(butter(2, [2600, 6000], "bp", fs=sr, output="sos"), x)
    voiced = x[np.abs(x) > 0.02]
    x = x * (0.13 / np.sqrt(np.mean(voiced**2)))
    x = np.tanh(x * 1.15) / 1.15
    n = int(0.012 * sr)
    x[:n] *= np.linspace(0, 1, n)
    x[-n:] *= np.linspace(1, 0, n)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        with wave.open(tmp.name, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(sr)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", tmp.name, "-ar", "48000",
             "-b:a", "160k", str(OUT / f"{line['id']}.mp3")],
            check=True,
        )
    manifest.append({
        "id": line["id"],
        "scene": line["scene"],
        "text": line["text"],
        "seconds": round(len(x) / sr, 3),
        # Start of each sentence inside the line, for on-screen cues.
        "parts": parts,
    })
    print(line["id"], manifest[-1]["seconds"], line["text"])

dst = ROOT / "src/cnc/voice.json"
dst.parent.mkdir(parents=True, exist_ok=True)
dst.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
print("total", sum(m["seconds"] for m in manifest))
