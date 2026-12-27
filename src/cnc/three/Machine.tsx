/**
 * A stylised three-axis vertical mill, proportions simplified so every moving
 * part is visible. Centimetres. The tool tip stays at x = 0, z = 0; the table
 * carries the work under it, as on a real machine.
 */
import React, { useMemo } from "react";
import * as THREE from "three";
import { STOCK_TOP } from "../camera";
import type { Rig } from "../rig";
import { type AxisName } from "../theme";
import { Box, Cyl, makeScrew, type Mats, screwAngle } from "./kit";
import { HEAD_OFFSET, Tool } from "./Tool";

const HandWheel: React.FC<{ mat: THREE.Material; mats: Mats; turn: number; scale: number }> = ({
  mat, mats, turn, scale,
}) =>
  scale < 0.01 ? null : (
    // Axis along +x, wheel plane is y/z.
    <group scale={scale} rotation={[turn, 0, 0]}>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[2.2, 0, 0]} material={mat} castShadow>
        <torusGeometry args={[3.1, 0.42, 16, 56]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[(i * Math.PI) / 3, 0, 0]}>
          <Box size={[0.5, 6, 0.6]} at={[2.2, 0, 0]} mat={mats.steelDark} r={0.12} />
        </group>
      ))}
      <Cyl r={0.8} h={2.8} at={[1.4, 0, 0]} axis="x" mat={mats.steelDark} />
      <Cyl r={0.5} h={2.4} at={[3.6, 2.6, 0]} axis="x" mat={mats.dark} />
    </group>
  );

const Motor: React.FC<{ mat: THREE.Material; mats: Mats; scale: number }> = ({ mat, mats, scale }) =>
  scale < 0.01 ? null : (
    <group scale={scale}>
      <Box size={[0.8, 4.4, 4.4]} at={[0.4, 0, 0]} mat={mats.dark} r={0.2} />
      <Box size={[5, 4, 4]} at={[3.3, 0, 0]} mat={mat} r={0.45} />
      <Cyl r={1.75} h={1.5} at={[6.4, 0, 0]} axis="x" mat={mats.dark} />
      <Box size={[1.5, 1, 1.6]} at={[4.4, 2.2, 0]} mat={mats.dark} r={0.2} />
    </group>
  );

const Drive: React.FC<{
  axis: AxisName; mats: Mats; rig: Rig; turn: number;
}> = ({ axis, mats, rig, turn }) => (
  <>
    <HandWheel mat={mats[axis]} mats={mats} turn={turn} scale={rig.wheels} />
    <Motor mat={mats[axis]} mats={mats} scale={rig.motors} />
  </>
);

/** World position of each motor's cable socket. */
export const sockets = (r: Rig): Record<AxisName, [number, number, number]> => ({
  x: [23.6 + 4.4, 9.3 + 2.6, r.y / 10],
  y: [0, 6.1 + 2.6, 15.4 + 4.4],
  z: [0 - 2.6, 47 + 4.4, -11.2],
});

export const Machine: React.FC<{
  rig: Rig;
  mats: Mats;
  frame: number;
  /** Replaces the end mill. Its origin is the tool tip. */
  tool?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ rig, mats, frame, tool, children }) => {
  const tx = -rig.x / 10;
  const sz = rig.y / 10;
  const tip = STOCK_TOP + rig.z / 10;

  const screwX = useMemo(() => makeScrew(40, 0.62), []);
  const screwY = useMemo(() => makeScrew(26, 0.55), []);
  const screwZ = useMemo(() => makeScrew(36, 0.55), []);

  const table = useMemo(() => mats.steelDark.clone(), [mats]);
  const vise = useMemo(() => mats.iron.clone(), [mats]);
  const jaw = useMemo(() => mats.steel.clone(), [mats]);
  const trim = useMemo(() => mats.x.clone(), [mats]);
  const slot = useMemo(() => mats.dark.clone(), [mats]);
  for (const [m, min] of [[table, 0.16], [vise, 0.12], [jaw, 0.12], [trim, 0.14], [slot, 0.1]] as const) {
    m.transparent = rig.xray > 0.001;
    m.opacity = 1 - (1 - min) * rig.xray;
    m.depthWrite = rig.xray < 0.5;
    m.needsUpdate = true;
  }

  return (
    <group>
      {/* Base */}
      <Box size={[30, 4.4, 38]} at={[0, 3, -2]} mat={mats.iron} r={0.7} />
      {[[-12, 14], [12, 14], [-12, -18], [12, -18]].map(([x, z], i) => (
        <Cyl key={i} r={1.5} r2={1.2} h={0.9} at={[x, 0.45, z]} mat={mats.dark} />
      ))}
      {/* Y rails and screw */}
      {[-8.5, 8.5].map((x) => (
        <Box key={x} size={[1.3, 0.8, 27]} at={[x, 5.5, 1.5]} mat={mats.steel} r={0.12} />
      ))}
      <group position={[0, 6.1, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={screwY} material={mats.steel} rotation={[screwAngle(sz), 0, 0]} castShadow />
      </group>
      <Box size={[4, 2.4, 1]} at={[0, 6.1, 14.8]} mat={mats.iron} />
      <group position={[0, 6.1, 15.4]} rotation={[0, -Math.PI / 2, 0]}>
        <Drive axis="y" mats={mats} rig={rig} turn={-screwAngle(sz) * 0.5} />
      </group>

      {/* Column and Z drive */}
      <Box size={[15, 42, 8]} at={[0, 26, -17]} mat={mats.body} r={0.8} />
      <Box size={[12, 40, 0.5]} at={[0, 26, -12.9]} mat={mats.iron} r={0.1} />
      {[-4.6, 4.6].map((x) => (
        <Box key={x} size={[1.2, 38, 0.9]} at={[x, 26, -12.3]} mat={mats.steel} r={0.12} />
      ))}
      <group position={[0, 27, -11.6]} rotation={[0, 0, Math.PI / 2]}>
        <mesh geometry={screwZ} material={mats.steel} rotation={[screwAngle(rig.z / 10), 0, 0]} castShadow />
      </group>
      <Box size={[6, 1.2, 5]} at={[0, 46.6, -12.6]} mat={mats.iron} />
      <group position={[0, 47.2, -11.6]} rotation={[0, 0, Math.PI / 2]}>
        <Drive axis="z" mats={mats} rig={rig} turn={screwAngle(rig.z / 10) * 0.5} />
      </group>

      {/* Head */}
      <group position={[0, tip, 0]}>
        {tool ?? <Tool angle={-frame * 0.83 * rig.spin} spin={rig.spin} mats={mats} />}
        <Box size={[11, 10, 1.6]} at={[0, HEAD_OFFSET + 5.4, -10.8]} mat={mats.iron} r={0.3} />
        <Box size={[8.4, 11, 13.4]} at={[0, HEAD_OFFSET + 5.3, -3.6]} mat={mats.body} r={1} />
        <Cyl r={2.9} h={3} at={[0, HEAD_OFFSET + 12, -0.6]} mat={mats.dark} />
        <Box size={[8.5, 0.5, 13.5]} at={[0, HEAD_OFFSET + 2.2, -3.6]} mat={mats.z} r={0.1} cast={false} />
      </group>

      {/* Saddle moves with Y */}
      <group position={[0, 0, sz]}>
        {[-8.5, 8.5].map((x) =>
          [-3.2, 3.2].map((z) => (
            <Box key={`${x}${z}`} size={[2.4, 1.1, 2.6]} at={[x, 6.1, z]} mat={mats.dark} r={0.15} />
          )),
        )}
        <Box size={[44, 1.5, 10]} at={[0, 7.3, 0]} mat={mats.iron} r={0.3} />
        <Box size={[44.1, 0.36, 10.1]} at={[0, 7.3, 0]} mat={mats.y} r={0.08} cast={false} />
        {[-3.7, 3.7].map((z) => (
          <Box key={z} size={[42, 0.6, 1]} at={[0, 8.3, z]} mat={mats.steel} r={0.1} />
        ))}
        <mesh geometry={screwX} material={mats.steel} position={[0, 9.3, 0]} rotation={[screwAngle(tx), 0, 0]} castShadow />
        {[-21, 21].map((x) => (
          <Box key={x} size={[1.4, 2.8, 4]} at={[x, 9.1, 0]} mat={mats.dark} r={0.2} />
        ))}
        <group position={[21.7, 9.3, 0]}>
          <Drive axis="x" mats={mats} rig={rig} turn={screwAngle(tx) * 0.5} />
        </group>

        {/* Table moves with X */}
        <group position={[tx, 0, 0]}>
          {[-9, 9].map((x) =>
            [-3.7, 3.7].map((z) => (
              <Box key={`${x}${z}`} size={[3, 1.7, 1.9]} at={[x, 9.4, z]} mat={mats.dark} r={0.15} />
            )),
          )}
          {/* Ball nut */}
          <Cyl r={1.15} h={2.6} at={[0, 9.3, 0]} axis="x" mat={mats.brass} />
          <Cyl r={1.5} h={0.6} at={[-1.5, 9.3, 0]} axis="x" mat={mats.brass} />
          <Box size={[30, 1.5, 13]} at={[0, 11.25, 0]} mat={table} r={0.2} />
          <Box size={[30.1, 0.36, 13.1]} at={[0, 11.05, 0]} mat={trim} r={0.08} cast={false} />
          {[-4.3, 4.3].map((z) => (
            <Box key={z} size={[30.05, 0.3, 0.7]} at={[0, 11.9, z]} mat={slot} r={0.05} cast={false} />
          ))}
          {/* Vise */}
          <Box size={[14, 1.2, 11.6]} at={[0, 12.6, 0]} mat={vise} r={0.2} />
          <Box size={[14, 2.1, 1.8]} at={[0, 13.1, 4.95]} mat={vise} r={0.2} />
          <Box size={[14, 2.1, 1.8]} at={[0, 13.1, -4.95]} mat={vise} r={0.2} />
          <Box size={[13, 0.7, 0.3]} at={[0, 13.65, 4.12]} mat={jaw} r={0.04} />
          <Box size={[13, 0.7, 0.3]} at={[0, 13.65, -4.12]} mat={jaw} r={0.04} />
          <group position={[0, STOCK_TOP, 0]}>{children}</group>
        </group>
      </group>
    </group>
  );
};
