/** Accuracy, repetition, recap and closing title. */
import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { ramp, readout, rigAt } from "../rig";
import { AXIS, C, SANS } from "../theme";
import { at, part, S, within } from "../timeline";
import { FIELD } from "../three/Workpiece";
import { Heading, presence, rise, Svg } from "./kit";

export const Result: React.FC = () => {
  const f = useCurrentFrame() + S.result;
  const scale = presence(f, within("r1", 0.2), at("r2", -2));
  const hair = presence(f, within("r1", 0.72), at("r2", -2));
  // Drawn to scale: 6 px per thousandth of a millimetre.
  const px = 6;
  const n = Math.max(1, Math.round(FIELD * Math.pow(ramp(f, at("r2", 2), at("r2", 60), (t) => t), 1.7)));
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 1150, top: 96, ...rise(f, within("r1", 0.16), at("r2", -4)) }}>
        <Heading size={64} style={{ fontWeight: 600, color: C.inkSoft }}>Sai số cỡ</Heading>
        <Heading size={168} style={{ lineHeight: 1.05, color: C.x }}>0,01 mm</Heading>
      </div>
      <Svg>
        <g opacity={scale}>
          <rect x={1160} y={460 + 210 - (10 * px) / 2} width={10 * px} height={10 * px} fill={C.x} />
          <text x={1190} y={460 + 210 + 84} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={44} fill={C.x}>
            0,01
          </text>
        </g>
        <g opacity={hair}>
          <circle cx={1540} cy={670} r={35 * px} fill="#5b4334" />
          <circle cx={1540} cy={670} r={35 * px - 16} fill="#7a5b47" />
          {["Sợi tóc", "khoảng", "0,07 mm"].map((s, n) => (
            <text
              key={s} x={1540} y={626 + n * 62} textAnchor="middle" fontFamily={SANS}
              fontWeight={n === 1 ? 500 : 700} fontSize={n === 1 ? 44 : 54} fill="#fff"
            >
              {s}
            </text>
          ))}
        </g>
      </Svg>
      <div style={{ position: "absolute", left: 110, top: 84, ...rise(f, at("r2", 0), S.end) }}>
        <Heading size={150} style={{ lineHeight: 1 }}>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{n.toLocaleString("vi-VN")}</span> cái như một
        </Heading>
      </div>
    </AbsoluteFill>
  );
};

const STEPS = ["Vẽ chi tiết", "Tính đường dao", "Viết thành lệnh", "Máy chạy theo"];

export const End: React.FC = () => {
  const f = useCurrentFrame() + S.end;
  const recapOut = at("e2", -8);
  const recap = presence(f, S.end, recapOut, 1, 8);
  const r = readout(rigAt(f));
  return (
    <AbsoluteFill>
      {recap > 0 ? (
        <AbsoluteFill style={{ background: C.bgBottom, opacity: recap }}>
          {STEPS.map((s, i) => {
            // The first card is up from the cut, the others arrive with their words.
            const k = i ? part("e1", i) : S.end + 6;
            const w = 410;
            return (
              <div key={s} style={{ position: "absolute", left: 95 + i * (w + 30), top: 170, width: w, ...rise(f, k - 6, Infinity, 60) }}>
                <Img
                  src={staticFile(`cnc/recap-${i + 1}.jpg`)}
                  style={{ width: w, height: 510, objectFit: "cover", borderRadius: 16, display: "block" }}
                />
                <div style={{ display: "flex", gap: 14, marginTop: 26, fontFamily: SANS, color: C.ink, alignItems: "baseline" }}>
                  <span style={{ fontSize: 88, fontWeight: 700, lineHeight: 1, color: C.x }}>{i + 1}</span>
                  <span style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.15, whiteSpace: "nowrap" }}>{s}</span>
                </div>
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}
      <div style={{ position: "absolute", left: 120, top: 150 }}>
        <div style={rise(f, at("e2", 4), Infinity, 40)}>
          <Heading size={196} style={{ lineHeight: 1 }}>CNC</Heading>
        </div>
        <div style={rise(f, within("e2", 0.54), Infinity, 40)}>
          <Heading size={104} style={{ marginTop: 26 }}>Biến con số<br />thành chuyển động</Heading>
        </div>
        <div style={{ marginTop: 44, display: "flex", gap: 46, opacity: presence(f, within("e2", 0.62)) }}>
          {(["x", "y", "z"] as const).map((a) => (
            <div key={a} style={{ fontSize: 76, fontWeight: 700, lineHeight: 1, display: "flex", gap: 16, width: 226 }}>
              <span style={{ fontFamily: SANS, color: AXIS[a] }}>{a.toUpperCase()}</span>
              <span style={{ fontFamily: SANS, fontVariantNumeric: "tabular-nums", color: C.ink }}>{Math.round(r[a])}</span>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
