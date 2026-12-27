/**
 * The narration drives every cue. voice.json holds the measured length of each
 * line; GAP is the silence before it. Swap the voice, update voice.json and
 * the film retimes itself.
 */
import voice from "./voice.json";

export const FPS = 30;

/** Seconds of silence before each line. */
const GAP: Record<string, number> = {
  h1: 0.47, h2: 0.35, h3: 0.45,
  w1: 2.6, w2: 0.5, w3: 0.5,
  a1: 0.8, a2: 0.45, a3: 0.65, a4: 0.65, a5: 0.9,
  c1: 1.9, c2: 0.55, c3: 0.4, c4: 0.9,
  d1: 1.2, d2: 0.5, d3: 0.45, d4: 0.7, d5: 1.0,
  k1: 1.1, k2: 0.7, k3: 0.8, k4: 0.5,
  r1: 2.2, r2: 0.8,
  e1: 1.6, e2: 0.7,
};
const TAIL = 3.2;

export type Line = {
  id: string;
  scene: string;
  text: string;
  /** Frames. */
  from: number;
  to: number;
  parts: number[];
};

let t = 0;
export const LINES: Line[] = voice.map((v) => {
  t += GAP[v.id] ?? 0.5;
  const from = Math.round(t * FPS);
  t += v.seconds;
  return {
    id: v.id,
    scene: v.scene,
    text: v.text,
    from,
    to: Math.round(t * FPS),
    parts: v.parts.map((p) => from + Math.round(p * FPS)),
  };
});

export const CNC_DURATION = Math.round((t + TAIL) * FPS);

const byId = Object.fromEntries(LINES.map((l) => [l.id, l]));

/** First frame of a line, plus an optional offset in frames. */
export const at = (id: string, offset = 0) => byId[id].from + offset;
/** Last frame of a line, plus an optional offset in frames. */
export const end = (id: string, offset = 0) => byId[id].to + offset;
/** Frame at a fraction of the way through a line. */
export const within = (id: string, k: number) =>
  Math.round(byId[id].from + (byId[id].to - byId[id].from) * k);
export const part = (id: string, i: number) => byId[id].parts[i];

/** Scene boundaries. Cuts sit just before the first word of the next scene. */
export const S = {
  hook: 0,
  what: at("w1", -10),
  axes: at("a1", -14),
  code: at("c1", -22),
  drive: at("d1", -20),
  cut: at("k1", -22),
  result: at("r1", -16),
  end: at("e1", -24),
} as const;
