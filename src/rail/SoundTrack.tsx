/**
 * Voice, music and effects. Machine sounds are derived from the motion itself,
 * so a cut is heard exactly while it is seen.
 */
import { Audio } from "@remotion/media";
import React from "react";
import { Sequence, staticFile } from "remotion";
import { ducking } from "../lib/narration";
import { AIR, CROSS, cutterBusy, FIT, GO, JOB, latheAt, LIFT, millAt, OPEN, ramp, RETURN, SCAN, UNSCAN } from "./story";
import { at, end, LINES, part, RAIL_DURATION, S, within } from "./timeline";

const VOICE = 1.2;
const BED_OPEN = 0.34;
const BED_DUCKED = 0.13;

const own = (name: string) => staticFile(`rail/sfx/${name}.mp3`);
const shared = (name: string) => staticFile(`cnc/sfx/${name}.mp3`);

const DUCK = ducking(LINES, RAIL_DURATION, BED_DUCKED, BED_OPEN);
const clampFrame = (f: number) => Math.max(0, Math.min(RAIL_DURATION - 1, f));
/** 1 while someone is talking, 0 in the gaps. */
const speaking = (f: number) => 1 - (DUCK[clampFrame(f)] - BED_DUCKED) / (BED_OPEN - BED_DUCKED);
const bedVolume = (f: number) => {
  const i = clampFrame(f);
  return DUCK[i] * ramp(i, 0, 14) * (1 - ramp(i, RAIL_DURATION - 60, RAIL_DURATION - 3));
};

type Span = { from: number; to: number };
/** Runs of frames where something is true, joined across short gaps. */
const runs = (from: number, to: number, on: (f: number) => boolean): Span[] => {
  const out: Span[] = [];
  for (let f = from; f < to; f++) {
    if (!on(f)) continue;
    const last = out[out.length - 1];
    if (last && f - last.to <= 6) last.to = f + 1;
    else out.push({ from: f, to: f + 1 });
  }
  return out;
};

const TURNING = runs(S.lathe, S.mill, (f) => latheAt(f).tool.cutting);
const MILLING = [
  ...runs(S.mill, S.section, (f) => millAt(f).cutting),
  { from: CROSS.from + 3, to: CROSS.to },
  ...runs(S.rough, S.fit, (f) => cutterBusy(f) || (f >= JOB.bore.from && f < JOB.bore.to)),
];

/** A steady sound under a stretch of film, quieter under the voice. */
const Steady: React.FC<Span & { src: string; level: number; tail?: number }> = ({ from, to, src, level, tail = 8 }) => (
  <Sequence from={from} durationInFrames={to - from + tail} layout="none">
    <Audio
      src={src}
      volume={(f) => level * (1 - 0.7 * speaking(from + f)) * ramp(f, 0, 5) * (1 - ramp(f, to - from, to - from + tail - 1))}
    />
  </Sequence>
);

type Cue = { src: string; f: number; v: number };
const pop = (f: number, v = 0.3): Cue => ({ src: shared("pop"), f, v });
const whoosh = (f: number, v = 0.25): Cue => ({ src: shared("whoosh"), f, v });

/** The loose pin touches a wall once per half swing. */
const KNOCKS: number[] = [];
for (let f = FIT.dropSmall + 15; f < at("p3", 4); f += 8.5) KNOCKS.push(Math.round(f + 1));

const CUES: Cue[] = [
  { src: own("hiss"), f: end("h1", 2), v: 0.34 },
  { src: own("scan"), f: SCAN.from - 2, v: 0.42 },
  ...[0.17, 0.4, 0.64, 0.8].map((k) => pop(within("x1", k) - 4, 0.36)),
  pop(at("x2", 30)), pop(within("x2", 0.24)), pop(within("x2", 0.36), 0.24),
  whoosh(LIFT.from + 6, 0.34),
  pop(LIFT.to + 2),
  whoosh(S.lathe - 6), whoosh(at("t2", 30), 0.2),
  pop(part("t4", 1) + 10), { src: shared("chime"), f: part("t4", 1) + 28, v: 0.28 },
  whoosh(S.mill - 6), whoosh(at("m2", 2), 0.2),
  whoosh(OPEN.from - 2, 0.4),
  { src: own("thud"), f: AIR.from + 32, v: 0.3 }, pop(within("m5", 0.24)),
  { src: shared("chime"), f: AIR.hit + 14, v: 0.34 },
  whoosh(S.rough - 6), pop(within("c2", 0.02)), pop(within("c2", 0.2)), pop(at("c3", 4)), pop(at("c4", -2)),
  whoosh(S.fit - 6),
  { src: own("thud"), f: FIT.tryBig + 11, v: 0.62 },
  { src: own("thud"), f: FIT.tryBig + 33, v: 0.3 },
  { src: own("thud"), f: FIT.dropSmall + 13, v: 0.36 },
  ...KNOCKS.map((f, i) => ({ src: own("knock"), f, v: i % 2 ? 0.3 : 0.36 })),
  { src: own("slide"), f: FIT.slide + 4, v: 0.6 },
  { src: shared("chime"), f: FIT.slide + 38, v: 0.32 },
  whoosh(S.back - 4, 0.4), whoosh(RETURN.from + 10, 0.4),
  ...Array.from({ length: 10 }, (_, i) => ({
    src: own("clink"), f: Math.round(RETURN.from + RETURN.len - 8 + i * RETURN.step * 2.2), v: 0.13 + 0.05 * (i % 3),
  })),
  ...[0, 1, 2].map((i) => pop(part("f2", i) - 3, 0.34)),
  { src: own("scan"), f: UNSCAN.from - 4, v: 0.4 },
  { src: own("hiss"), f: GO - 6, v: 0.26 },
  { src: shared("chime"), f: Math.max(GO + 30, end("f3", 4)), v: 0.36 },
];

export const SoundTrack: React.FC = () => (
  <>
    {LINES.map((l) => (
      <Sequence key={l.id} name={`Voice ${l.id}`} from={l.from} durationInFrames={l.to - l.from + 8} layout="none">
        <Audio src={staticFile(`rail/vo/${l.id}.mp3`)} volume={VOICE} />
      </Sequence>
    ))}
    <Sequence name="Music" durationInFrames={RAIL_DURATION} layout="none">
      <Audio src={own("bed")} volume={bedVolume} />
    </Sequence>
    <Sequence name="Train arrives" durationInFrames={S.lathe} layout="none">
      <Audio src={own("arrive")} volume={(f) => 0.55 * (1 - 0.6 * speaking(f))} />
    </Sequence>
    <Sequence name="Train leaves" from={GO} layout="none">
      <Audio src={own("leave")} volume={(f) => 0.6 * (1 - 0.6 * speaking(GO + f)) * (1 - ramp(GO + f, RAIL_DURATION - 40, RAIL_DURATION - 2))} />
    </Sequence>
    {TURNING.map((s) => <Steady key={s.from} {...s} src={own("lathe")} level={0.3} />)}
    {MILLING.map((s) => <Steady key={s.from} {...s} src={shared("cutting")} level={0.28} />)}
    <Steady from={AIR.from} to={AIR.from + 32} src={own("air")} level={0.2} />
    <Steady from={AIR.hit + 6} to={S.rough - 4} src={own("air")} level={0.42} />
    {CUES.map((c, i) => (
      <Sequence key={i} name="Effect" from={c.f} durationInFrames={72} layout="none">
        <Audio src={c.src} volume={c.v} />
      </Sequence>
    ))}
  </>
);
