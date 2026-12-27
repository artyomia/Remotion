/**
 * Turns measured narration lengths into cue frames. The voice drives every cue:
 * swap the recording, update voice.json, and the film retimes itself.
 */
export type VoiceLine = { id: string; scene: string; text: string; seconds: number; parts: number[] };

export type Line = {
  id: string;
  scene: string;
  text: string;
  /** Frames. */
  from: number;
  to: number;
  /** Frame at which each sentence of the line starts. */
  parts: number[];
};

/** `gap` holds the seconds of silence before each line, `tail` those after the last. */
export const narrate = (voice: VoiceLine[], gap: Record<string, number>, fps: number, tail: number) => {
  let t = 0;
  const lines: Line[] = voice.map((v) => {
    t += gap[v.id] ?? 0.5;
    const from = Math.round(t * fps);
    t += v.seconds;
    return {
      id: v.id,
      scene: v.scene,
      text: v.text,
      from,
      to: Math.round(t * fps),
      parts: v.parts.map((p) => from + Math.round(p * fps)),
    };
  });
  const byId = Object.fromEntries(lines.map((l) => [l.id, l]));
  return {
    lines,
    duration: Math.round((t + tail) * fps),
    /** First frame of a line, plus an optional offset in frames. */
    at: (id: string, offset = 0) => byId[id].from + offset,
    /** Last frame of a line, plus an optional offset in frames. */
    end: (id: string, offset = 0) => byId[id].to + offset,
    /** Frame at a fraction of the way through a line. */
    within: (id: string, k: number) => Math.round(byId[id].from + (byId[id].to - byId[id].from) * k),
    part: (id: string, i: number) => byId[id].parts[i],
  };
};

/** Per-frame level for music that sits back while someone is talking. */
export const ducking = (lines: Line[], duration: number, low: number, high: number) =>
  Array.from({ length: duration }, (_, f) => {
    const gap = Math.min(...lines.map((l) => Math.max(0, l.from - f, f - l.to)));
    return low + (high - low) * Math.max(0, Math.min(1, (gap - 2) / 14));
  });
