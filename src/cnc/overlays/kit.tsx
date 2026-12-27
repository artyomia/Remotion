/** Small building blocks shared by the overlays. */
import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import type { Line } from "../../lib/narration";
import { ramp } from "../rig";
import { C, MONO, SANS } from "../theme";
import { LINES } from "../timeline";
import type { CodeLine, Token } from "../toolpath";

const out = Easing.bezier(0.16, 1, 0.3, 1);

/** 0..1 presence between two frames, quick in and quicker out. */
export const presence = (f: number, a: number, b = Infinity, inF = 12, outF = 7) =>
  Math.min(ramp(f, a, a + inF, out), 1 - (b === Infinity ? 0 : ramp(f, b - outF, b)));

/** Rise-and-fade style for a text block. */
export const rise = (f: number, a: number, b = Infinity, dist = 26): React.CSSProperties => ({
  opacity: presence(f, a, b),
  translate: `0px ${interpolate(f, [a, a + 16], [dist, 0], {
    easing: out,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  })}px`,
});

export const Svg: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => (
  <svg
    viewBox="0 0 1920 1080"
    width={1920}
    height={1080}
    style={{ position: "absolute", inset: 0, opacity }}
  >
    {children}
  </svg>
);

export type P2 = [number, number];
export const pts = (list: P2[]) => list.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

/** Stroke with a light casing, so it reads on both light and dark ground. */
export const Cased: React.FC<{
  points: P2[]; color: string; w?: number; casing?: number; dash?: string; close?: boolean;
}> = ({ points, color, w = 6, casing = 4, dash, close }) => {
  const Tag = close ? "polygon" : "polyline";
  const shared = {
    points: pts(points), fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const,
  };
  return (
    <>
      <Tag {...shared} stroke="#ffffff" strokeOpacity={0.92} strokeWidth={w + casing * 2} />
      <Tag {...shared} stroke={color} strokeWidth={w} strokeDasharray={dash} />
    </>
  );
};

/** Double-headed arrow; each head can be emphasised. */
export const Arrow: React.FC<{ a: P2; b: P2; color: string; toA: number; toB: number; w?: number }> = ({
  a, b, color, toA, toB, w = 14,
}) => {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const head = (p: P2, dir: number, k: number) => {
    const s = 34 + 20 * k;
    const tip: P2 = [p[0] + Math.cos(dir) * s, p[1] + Math.sin(dir) * s];
    const l: P2 = [p[0] - Math.sin(dir) * s * 0.72, p[1] + Math.cos(dir) * s * 0.72];
    const r: P2 = [p[0] + Math.sin(dir) * s * 0.72, p[1] - Math.cos(dir) * s * 0.72];
    return (
      <polygon points={pts([tip, l, r])} fill={color} stroke="#fff" strokeWidth={7} strokeLinejoin="round" paintOrder="stroke" />
    );
  };
  return (
    <>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeWidth={w + 8} />
      {head(a, ang + Math.PI, toA)}
      {head(b, ang, toB)}
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={w} />
    </>
  );
};

/** Name tag pinned to a point in the scene. */
export const Pin: React.FC<{
  f: number; from: number; to?: number; at: P2; label: P2; text: string; color?: string; size?: number;
}> = ({ f, from, to, at, label, text, color = C.ink, size = 46 }) => {
  const p = presence(f, from, to);
  if (p <= 0) return null;
  const k = ramp(f, from, from + 14, out);
  const lx = label[0];
  const ly = label[1];
  const up = ly < at[1];
  return (
    <>
      <Svg opacity={p}>
        <line
          x1={at[0]} y1={at[1]}
          x2={at[0] + (lx - at[0]) * k} y2={at[1] + (ly - at[1]) * k}
          stroke={color} strokeWidth={5}
        />
        <circle cx={at[0]} cy={at[1]} r={11} fill="#fff" stroke={color} strokeWidth={6} />
      </Svg>
      <div
        style={{
          position: "absolute",
          left: lx,
          top: ly,
          translate: `-50% ${up ? "-100%" : "0%"}`,
          opacity: p,
          background: color,
          color: "#fff",
          fontFamily: SANS,
          fontWeight: 600,
          fontSize: size,
          lineHeight: 1.2,
          padding: "8px 24px 10px",
          borderRadius: 10,
          whiteSpace: "nowrap",
        }}
      >
        {text}
      </div>
    </>
  );
};

const tokenColor = (t: Token) =>
  t.axis ? { x: C.xOnDark, y: C.yOnDark, z: C.zOnDark }[t.axis] : t.dim ? C.panelDim : C.panelText;

export const CodeText: React.FC<{ line: Pick<CodeLine, "tokens">; size: number; chars?: number }> = ({
  line, size, chars = Infinity,
}) => {
  let left = chars;
  return (
    <div
      style={{
        fontFamily: MONO, fontWeight: 700, fontSize: size, lineHeight: 1, display: "flex",
        gap: size * 0.55, whiteSpace: "nowrap", fontVariantLigatures: "none",
      }}
    >
      {line.tokens.map((t, i) => {
        const show = t.t.slice(0, Math.max(0, left));
        left -= t.t.length;
        return (
          <span key={i} style={{ color: tokenColor(t) }}>
            {show}
          </span>
        );
      })}
    </div>
  );
};

export const Panel: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div
    style={{
      position: "absolute",
      background: C.panel,
      borderRadius: 18,
      color: C.panelText,
      fontFamily: SANS,
      overflow: "hidden",
      ...style,
    }}
  >
    {children}
  </div>
);

export const Heading: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({
  children, size = 92, style,
}) => (
  <div
    style={{
      fontFamily: SANS, fontWeight: 700, fontSize: size, lineHeight: 1.14, color: C.ink,
      letterSpacing: "-0.01em", ...style,
    }}
  >
    {children}
  </div>
);

export const Subtitles: React.FC<{ f: number; lines?: Line[] }> = ({ f, lines = LINES }) => {
  const line = lines.find((l, i) => f >= l.from - 3 && f < Math.min(l.to + 14, (lines[i + 1]?.from ?? 1e9) - 3));
  if (!line) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 51 }}>
      {/* Line height equals the pill height, so two lines meet without overlapping. */}
      <div
        style={{
          maxWidth: 1500, textAlign: "center", textWrap: "balance",
          fontFamily: SANS, fontWeight: 500, fontSize: 40, lineHeight: "79px",
        }}
      >
        <span
          style={{
            background: "rgba(21,25,27,0.9)", color: "#fff", padding: "7px 24px 9px", borderRadius: 10,
            boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone",
          }}
        >
          {line.text.replace(/([XYZ]|\d) (?=\d|mili)/g, "$1\u00a0")}
        </span>
      </div>
    </AbsoluteFill>
  );
};

/** Vietnamese number formatting. */
export const vn = (v: number, d = 2) =>
  (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace("-", "\u2212").replace(".", ",");
