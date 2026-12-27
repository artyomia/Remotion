/** Everything written on top of the 3D scene, one component per scene. */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Heading, type P2, Pin, presence, rise, Svg } from "../../cnc/overlays/kit";
import { projector } from "../camera";
import { ADAPTER, ADAPTER_AT, AIR, AXLE, crossY, DRILL_CUT, DUCT, FIT, GO, LIFT, LINK, LINK_AT, PORT, ramp, settle, STATIONS } from "../story";
import { MONO, R, SANS } from "../theme";
import { AXLE_Y, HERO_AT, TRUCK_X, WHEELBASE } from "../three/Car";
import { AXIS_Y } from "../three/Lathe";
import { at, end, part, RAIL_DURATION, S, within } from "../timeline";

const off = (p: P2, dx: number, dy: number): P2 => [p[0] + dx, p[1] + dy];

/** Title with one supporting line, top left. */
const Title: React.FC<{ f: number; from: number; to: number; title: string; sub?: string; color?: string; subColor?: string; left?: number; top?: number }> = ({
  f, from, to, title, sub, color = R.ink, subColor = R.cutInk, left = 110, top = 84,
}) => {
  if (f < from || f > to + 8) return null;
  return (
    <div style={{ position: "absolute", left, top, ...rise(f, from, to) }}>
      <Heading size={104} style={{ color }}>{title}</Heading>
      {sub ? (
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 54, lineHeight: 1.25, color: subColor, marginTop: 6, ...rise(f, from + 8, to) }}>{sub}</div>
      ) : null}
    </div>
  );
};

/** The see-through car, then the axle on its own with its drawing. */
const Xray: React.FC<{ f: number }> = ({ f }) => {
  const p = projector(f);
  const w = (k: number) => within("x1", k) - 4;
  const off1 = at("x2", -8);
  const off2 = LIFT.from;
  const z = 5.16;
  const ax = TRUCK_X + WHEELBASE;
  const [hx, hy, hz] = HERO_AT;
  const scale = 11.5 / 40;
  const seat = (AXLE.half - 2) * scale;
  const r = AXLE.journal * scale;
  const draw = LIFT.to - 8;
  const show = presence(f, draw, S.lathe, 14, 5);
  const grow = ramp(f, draw, draw + 18, settle);
  const c0 = p(hx - 7, hy, hz);
  const c1 = p(hx + 7, hy, hz);
  return (
    <>
      <Pin f={f} from={w(0.17)} to={off1} at={p(TRUCK_X - WHEELBASE, AXLE_Y, 1.5)} label={off(p(TRUCK_X - WHEELBASE, AXLE_Y, 1.5), -150, 110)} text="Axles" color={R.cutInk} />
      <Pin f={f} from={w(0.4)} to={off1} at={p(33.2, 10.4, 1.6)} label={off(p(33.2, 10.4, 1.6), 150, -190)} text="Valves" color={R.cutInk} />
      <Pin f={f} from={w(0.64)} to={off1} at={p(-9.5, 5, 6.1)} label={off(p(-9.5, 5, 6.1), -110, 120)} text="Links" color={R.cutInk} />
      <Pin f={f} from={w(0.8)} to={off1} at={p(41.3, 4.6, 0)} label={off(p(41.3, 4.6, 0), 130, -110)} text="Pins" color={R.cutInk} />

      <Pin f={f} from={at("x2", 30)} to={off2} at={p(ax, AXLE_Y, 1.4)} label={off(p(ax, AXLE_Y, 1.4), 330, -120)} text="Axle" color={R.cutInk} size={42} />
      <Pin f={f} from={within("x2", 0.24)} to={off2} at={p(ax, AXLE_Y + 1.2, z + 0.7)} label={off(p(ax, AXLE_Y + 1.2, z + 0.7), 200, 190)} text="Adapter" color={R.cutInk} size={42} />
      <Pin f={f} from={within("x2", 0.36)} to={off2} at={p(TRUCK_X, AXLE_Y + 2.7, z + 0.7)} label={off(p(TRUCK_X, AXLE_Y + 2.7, z + 0.7), -330, -110)} text="Side frame" color="#2a6da6" size={42} />

      <Title f={f} from={at("x3", 6)} to={S.lathe} title="CNC" sub="Computer numerical control" color="#ffffff" subColor="#9fd0ff" />
      {show > 0 ? (
        <>
          <Svg opacity={show}>
            <line x1={c0[0]} y1={c0[1]} x2={c0[0] + (c1[0] - c0[0]) * grow} y2={c1[1]} stroke="#ffffff" strokeWidth={3} strokeDasharray="34 10 6 10" strokeOpacity={0.85} />
            {[-1, 1].map((s) => {
              const a = p(hx + s * seat, hy + r, hz);
              const b = p(hx + s * seat, hy - r, hz);
              const tail = 118 * grow;
              return (
                <g key={s} stroke="#ffffff" strokeWidth={4} fill="#ffffff">
                  <line x1={a[0]} y1={a[1] - tail} x2={a[0]} y2={a[1] - 16} />
                  <line x1={b[0]} y1={b[1] + tail} x2={b[0]} y2={b[1] + 16} />
                  <polygon points={`${a[0]},${a[1] - 2} ${a[0] - 9},${a[1] - 26} ${a[0] + 9},${a[1] - 26}`} stroke="none" />
                  <polygon points={`${b[0]},${b[1] + 2} ${b[0] - 9},${b[1] + 26} ${b[0] + 9},${b[1] + 26}`} stroke="none" />
                </g>
              );
            })}
          </Svg>
          {[-1, 1].map((s) => {
            const a = p(hx + s * seat, hy + r, hz);
            return (
              <div key={s} style={{ position: "absolute", left: a[0], top: a[1] - 118, translate: "-50% -100%", opacity: presence(f, draw + 10, S.lathe, 12, 5), fontFamily: MONO, fontWeight: 700, fontSize: 52, color: "#fff", whiteSpace: "nowrap" }}>
                Ø 6.2 in
              </div>
            );
          })}
          <div style={{ position: "absolute", left: 0, right: 0, top: p(hx, hy - 2.1, hz)[1] + 60, textAlign: "center", opacity: presence(f, draw + 18, S.lathe, 12, 5), fontFamily: SANS, fontWeight: 500, fontSize: 38, color: "#c3d6e6" }}>
            Bearing seats of a Class F freight car axle
          </div>
        </>
      ) : null}
    </>
  );
};

const Turning: React.FC<{ f: number }> = ({ f }) => {
  const p = projector(f);
  const s = p(17.9, AXIS_Y + AXLE.journal * 0.6, 1.2);
  const n = part("t4", 1) + 26;
  return (
    <>
      <Title f={f} from={at("t2", 34)} to={at("t3", -8)} title="Turning" sub="The part spins" left={620} top={70} />
      <Pin f={f} from={part("t4", 1) + 10} to={S.mill} at={s} label={off(s, 60, 250)} text="Bearing seat" color={R.cutInk} />
      {f >= n - 2 ? (
        <div style={{ position: "absolute", left: 150, top: 92, ...rise(f, n, S.mill) }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 48, color: R.inkSoft }}>Held to about</div>
          <Heading size={150} style={{ color: R.cutInk, lineHeight: 1.05 }}>0.001 in</Heading>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 54, color: R.ink }}>0.025 mm</div>
        </div>
      ) : null}
    </>
  );
};

const Milling: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Title f={f} from={at("m2", 6)} to={at("m3", -6)} title="Milling" sub="The tool spins" />
    <Title f={f} from={at("m3", 4)} to={DRILL_CUT} title="Face" />
    <Title f={f} from={DRILL_CUT + 2} to={S.section} title="Drill" />
  </>
);

const Passages: React.FC<{ f: number }> = ({ f }) => {
  const p = projector(f);
  const inlet = p(-PORT.x, 8.5, 0);
  const outlet = p(PORT.x, 8.5, 0);
  const wall = p(-PORT.x, (DUCT.bottom + crossY(f) + DUCT.r) / 2, 0.1);
  const tag = (text: string, at2: P2, from: number, to: number, color: string) => (
    <div style={{ position: "absolute", left: at2[0], top: at2[1], translate: "-50% -100%", opacity: presence(f, from, to), fontFamily: SANS, fontWeight: 700, fontSize: 52, color, whiteSpace: "nowrap" }}>{text}</div>
  );
  return (
    <>
      {tag("Air in", off(inlet, 0, -64), AIR.from, S.rough, "#0d55b5")}
      {tag("Air out", off(outlet, 0, -64), AIR.hit + 40, S.rough, "#0d55b5")}
      <Pin f={f} from={within("m5", 0.24)} to={AIR.hit} at={wall} label={off(wall, -430, 60)} text="Blocked" color={R.bad} />
      <Pin f={f} from={AIR.hit + 12} to={S.rough} at={p(-PORT.x, crossY(f), 0.1)} label={off(p(-PORT.x, crossY(f), 0.1), -430, 60)} text="The holes meet" color={R.good} />
    </>
  );
};

const Swatch: React.FC<{ f: number; from: number; to: number; color: string; text: string; top: number }> = ({ f, from, to, color, text, top }) => (
  <div style={{ position: "absolute", left: 1420, top, display: "flex", alignItems: "center", gap: 26, ...rise(f, from, to) }}>
    <div style={{ width: 58, height: 58, borderRadius: 10, background: color }} />
    <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 60, color: R.ink }}>{text}</div>
  </div>
);

const Blanks: React.FC<{ f: number }> = ({ f }) => {
  const p = projector(f);
  const cast = p(ADAPTER_AT[0] - 1, ADAPTER.h - 1.2, ADAPTER.d / 2);
  const forge = p(LINK_AT[0] + 0.4, LINK_AT[1] + LINK.top - 0.6, 1);
  const to = at("c3", -6);
  return (
    <>
      <Pin f={f} from={within("c2", 0.02)} to={to} at={cast} label={off(cast, -40, -230)} text="Casting" />
      <Pin f={f} from={within("c2", 0.2)} to={to} at={forge} label={off(forge, 60, -260)} text="Forging" />
      <Swatch f={f} from={at("c3", 4)} to={S.fit} color={R.cut} text="Cut by CNC" top={800} />
      <Swatch f={f} from={at("c4", -2)} to={S.fit} color={R.rough} text="Left rough" top={880} />
    </>
  );
};

const Pins: React.FC<{ f: number }> = ({ f }) => {
  const p = projector(f);
  const tag = (i: number, text: string, color: string, from: number, to: number) => {
    if (f < from || f > to + 8) return null;
    const a = p(STATIONS[i] + 4.1, i === 1 ? 10.7 : 11.4, 0);
    return (
      <div style={{ position: "absolute", left: a[0], top: a[1], translate: "0 -50%" }}>
        <Heading size={96} style={{ color, whiteSpace: "nowrap", ...rise(f, from, to) }}>{text}</Heading>
      </div>
    );
  };
  return (
    <>
      {tag(0, "Too big", R.bad, FIT.tryBig + 10, part("p2", 1) - 14)}
      {tag(1, "Too small", R.bad, FIT.dropSmall + 10, at("p3", -2))}
      {tag(2, "Cut to size", R.good, FIT.slide + 22, S.back)}
    </>
  );
};

const Recap: React.FC<{ f: number }> = ({ f }) => {
  const rows = [["Turned", "axles, pins"], ["Milled", "valves"], ["Finished where they fit", "links, adapters"]];
  const out = end("f2", 14);
  return (
    <div style={{ position: "absolute", left: 110, top: 70 }}>
      {rows.map(([a, b], i) => {
        const from = part("f2", i) - 3;
        return (
          <div key={a} style={{ display: "flex", alignItems: "baseline", gap: 28, height: 92, ...rise(f, from, out) }}>
            <span style={{ fontFamily: SANS, fontWeight: 700, fontSize: 68, color: "#fff" }}>{a}</span>
            <span style={{ fontFamily: SANS, fontWeight: 500, fontSize: 46, color: "#ffb27a" }}>{b}</span>
          </div>
        );
      })}
    </div>
  );
};

const End: React.FC<{ f: number }> = ({ f }) => {
  const from = Math.max(GO + 30, end("f3", 4));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", ...rise(f, from, RAIL_DURATION + 20) }}>
      <Heading size={132}>CNC machining for rail</Heading>
    </div>
  );
};

/** `title` shows the closing title; the brand version has its own ending. */
export const Labels: React.FC<{ title: boolean }> = ({ title }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {f >= at("x1", -6) && f < S.lathe ? <Xray f={f} /> : null}
      {f >= S.lathe && f < S.mill ? <Turning f={f} /> : null}
      {f >= S.mill && f < S.section ? <Milling f={f} /> : null}
      {f >= S.section && f < S.rough ? <Passages f={f} /> : null}
      {f >= S.rough && f < S.fit ? <Blanks f={f} /> : null}
      {f >= S.fit && f < S.back ? <Pins f={f} /> : null}
      {f >= S.back ? <><Recap f={f} />{title ? <End f={f} /> : null}</> : null}
    </AbsoluteFill>
  );
};
