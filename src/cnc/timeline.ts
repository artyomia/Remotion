/**
 * The narration drives every cue. voice.json holds the measured length of each
 * line; GAP is the silence before it. Swap the voice, update voice.json and
 * the film retimes itself.
 */
import { narrate } from "../lib/narration";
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

const film = narrate(voice, GAP, FPS, TAIL);
export const LINES = film.lines;
export const CNC_DURATION = film.duration;
export const { at, end, within, part } = film;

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
