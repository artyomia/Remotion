/** The narration drives every cue; see lib/narration.ts. */
import { narrate } from "../lib/narration";
import voice from "./voice.json";

export const FPS = 30;
export const W = 1920;
export const H = 1080;

/** Seconds of silence before each line: room for the picture to act. */
const GAP: Record<string, number> = {
  h1: 1.3, h2: 0.55,
  x1: 1.5, x2: 0.7, x3: 0.9,
  t1: 1.1, t2: 0.6, t3: 0.7, t4: 0.9,
  m1: 1.3, m2: 0.5, m3: 0.7, m4: 1.9, m5: 0.7,
  c1: 1.7, c2: 0.45, c3: 0.6, c4: 1.1,
  p1: 1.2, p2: 0.6, p3: 0.8,
  f1: 1.2, f2: 1.9, f3: 0.9,
};

const film = narrate(voice, GAP, FPS, 4.6);
export const LINES = film.lines;
export const RAIL_DURATION = film.duration;
export const { at, end, within, part } = film;

/** Scene boundaries. Cuts sit just before the first word of the next scene. */
export const S = {
  car: 0,
  lathe: at("t1", -16),
  mill: at("m1", -14),
  section: at("m4", -18),
  rough: at("c1", -16),
  fit: at("p1", -14),
  back: at("f1", -14),
} as const;
