/**
 * Voice, music and effects. Servo sounds are derived from the rig itself, so
 * every axis move is heard exactly when it is seen.
 */
import { Audio } from "@remotion/media";
import React from "react";
import { interpolate, Sequence, staticFile } from "remotion";
import { EX, POINTS, ramp, rigAt, SWAP } from "./rig";
import type { AxisName } from "./theme";
import { at, CNC_DURATION, end, LINES, part, S, within } from "./timeline";

const VOICE = 1.2;
const BED_OPEN = 0.36;
const BED_DUCKED = 0.13;

const sfx = (name: string) => staticFile(`cnc/sfx/${name}.mp3`);

/** Music sits back while someone is talking and comes up in the gaps. */
const DUCK = Array.from({ length: CNC_DURATION }, (_, f) => {
  const gap = Math.min(...LINES.map((l) => Math.max(0, l.from - f, f - l.to)));
  return interpolate(gap, [2, 16], [BED_DUCKED, BED_OPEN], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
});
const bedVolume = (f: number) => {
  const i = Math.max(0, Math.min(CNC_DURATION - 1, f));
  return DUCK[i] * ramp(i, 0, 12) * (1 - ramp(i, CNC_DURATION - 50, CNC_DURATION - 2));
};

type Move = { axis: AxisName; from: number; len: number };

/** Runs of frames in which an axis is really moving. */
const MOVES: Move[] = (() => {
  const out: Move[] = [];
  for (const axis of ["x", "y", "z"] as const) {
    let start = -1;
    for (let f = S.what + 1; f < S.cut; f++) {
      const moving = Math.abs(rigAt(f)[axis] - rigAt(f - 1)[axis]) > 0.12;
      if (moving && start < 0) start = f;
      if (!moving && start >= 0) {
        if (f - start >= 6) out.push({ axis, from: start - 1, len: f - start + 2 });
        start = -1;
      }
    }
  }
  return out;
})();

type Cue = { name: string; f: number; v: number; rate?: number };

const CUES: Cue[] = [
  { name: "whoosh", f: S.what - 8, v: 0.35 },
  { name: "pop", f: SWAP, v: 0.4 },
  { name: "whoosh", f: S.axes - 4, v: 0.2 },
  { name: "pop", f: at("a2", 2), v: 0.32 },
  { name: "pop", f: at("a3", 2), v: 0.32 },
  { name: "pop", f: at("a4", 2), v: 0.32 },
  ...POINTS.map((p) => ({ name: "tick", f: p.f, v: 0.5 })),
  { name: "whoosh", f: at("c1", -14), v: 0.25 },
  // One tick per typed line of code.
  ...Array.from({ length: 12 }, (_, i) => ({
    name: "tick",
    f: Math.round(at("c3", 6) + (i / 12) * (at("c4") - at("c3") - 30)),
    v: 0.24,
  })),
  { name: "pop", f: within("c4", 0.35), v: 0.26 },
  { name: "pop", f: within("c4", 0.56), v: 0.26 },
  { name: "pop", f: within("c4", 0.76), v: 0.26 },
  { name: "chime", f: EX.to, v: 0.28 },
  { name: "whoosh", f: at("d1", -14), v: 0.25 },
  { name: "pop", f: at("d2", 2), v: 0.26 },
  { name: "pop", f: within("d2", 0.76), v: 0.26 },
  { name: "pop", f: within("d3", 0.25), v: 0.26 },
  { name: "pop", f: within("d3", 0.72), v: 0.26 },
  { name: "whoosh", f: at("d4", -8), v: 0.2 },
  { name: "chime", f: part("d5", 1) + 34, v: 0.3 },
  { name: "chime", f: end("k4", 14), v: 0.42 },
  { name: "whoosh", f: S.result - 8, v: 0.25 },
  { name: "whoosh", f: at("r2", -6), v: 0.35 },
  ...[0, 1, 2, 3].map((i) => ({ name: "pop", f: i ? part("e1", i) - 5 : S.end + 1, v: 0.36 })),
  { name: "whoosh", f: at("e2", -8), v: 0.28 },
  { name: "chime", f: within("e2", 0.62), v: 0.36 },
];

/** Cutting noise under a shot, with short fades so cuts do not click. */
const Cutting: React.FC<{ from: number; to: number; level: number; tail: number }> = ({ from, to, level, tail }) => (
  <Sequence name="Tiếng cắt" from={from} durationInFrames={to - from} layout="none">
    <Audio
      src={sfx("cutting")}
      volume={(f) => {
        const speaking = 1 - (DUCK[Math.min(CNC_DURATION - 1, from + f)] - BED_DUCKED) / (BED_OPEN - BED_DUCKED);
        return level * (1 - 0.75 * speaking) * ramp(f, 0, 6) * (1 - ramp(f, to - from - tail, to - from - 1));
      }}
    />
  </Sequence>
);

export const SoundTrack: React.FC = () => (
  <>
    {LINES.map((l) => (
      <Sequence key={l.id} name={`Lời ${l.id}`} from={l.from} durationInFrames={l.to - l.from + 8} layout="none">
        <Audio src={staticFile(`cnc/vo/${l.id}.mp3`)} volume={VOICE} />
      </Sequence>
    ))}
    <Sequence name="Nhạc nền" durationInFrames={CNC_DURATION} layout="none">
      <Audio src={sfx("bed")} volume={bedVolume} />
    </Sequence>
    <Cutting from={0} to={S.what + 4} level={0.3} tail={20} />
    <Cutting from={S.cut} to={end("k4", 10)} level={0.3} tail={24} />
    {MOVES.map((m) => {
      const manual = m.from < SWAP;
      const natural = manual ? 27 : 45;
      return (
        <Sequence key={`${m.axis}${m.from}`} name={`Trục ${m.axis}`} from={m.from} durationInFrames={m.len} layout="none">
          <Audio
            src={sfx(manual ? "ratchet" : `servo-${m.axis}`)}
            playbackRate={Math.max(0.5, Math.min(2, natural / m.len))}
            volume={manual ? 0.4 : 0.13}
          />
        </Sequence>
      );
    })}
    {CUES.map((c, i) => (
      <Sequence key={i} name={c.name} from={c.f} durationInFrames={50} layout="none">
        <Audio src={sfx(c.name)} volume={c.v} />
      </Sequence>
    ))}
  </>
);
