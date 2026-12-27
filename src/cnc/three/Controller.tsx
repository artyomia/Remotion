/** Control cabinet with a live coordinate screen, and the axis cables. */
import React, { useMemo } from "react";
import * as THREE from "three";
import { readout, type Rig } from "../rig";
import { type AxisName, C, SANS } from "../theme";
import { Box, Cyl, type Mats } from "./kit";
import { sockets } from "./Machine";

export const CTRL: [number, number, number] = [-35, 18.6, 7];
const YAW = 0.42;
const SW = 640;
const SH = 560;

const num = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace(".", ",");

const drawScreen = (g: CanvasRenderingContext2D, rig: Rig) => {
  g.fillStyle = "#14191c";
  g.fillRect(0, 0, SW, SH);
  g.fillStyle = "#26303a";
  g.fillRect(0, 0, SW, 78);
  g.fillStyle = "#e8eef0";
  g.font = `700 44px ${SANS}`;
  g.textBaseline = "middle";
  g.textAlign = "left";
  g.fillText("CNC", 30, 42);
  g.textAlign = "right";
  g.font = `500 32px ${SANS}`;
  g.fillStyle = "#8b989e";
  g.fillText("mm", SW - 30, 42);
  const r = readout(rig);
  (["x", "y", "z"] as const).forEach((a, i) => {
    const y = 162 + i * 150;
    g.fillStyle = { x: C.xOnDark, y: C.yOnDark, z: C.zOnDark }[a];
    g.textAlign = "left";
    g.font = `700 112px ${SANS}`;
    g.fillText(a.toUpperCase(), 34, y);
    g.fillStyle = "#ffffff";
    g.textAlign = "right";
    g.font = `700 112px ${SANS}`;
    g.fillText(num(r[a]), SW - 30, y);
  });
};

const Cable: React.FC<{
  axis: AxisName; rig: Rig; mats: Mats; grow: number; pulse: number | null;
}> = ({ axis, rig, mats, grow, pulse }) => {
  const curve = useMemo(() => {
    const end = new THREE.Vector3(...sockets(rig)[axis]);
    const start = new THREE.Vector3(CTRL[0] + 2, 1.2, CTRL[2] - 2);
    const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    const mid =
      axis === "x"
        ? [v(-24, 0.5, 21), v(8, 0.5, 23), v(28, 0.5, 14), v(34, 4, rig.y / 10 + 3), v(31, 13, rig.y / 10)]
        : axis === "y"
          ? [v(-24, 0.5, 19), v(-8, 0.5, 23), v(-2, 3, 24.5), v(-1, 9.5, 22.4)]
          : [v(-24, 0.5, -4), v(-14, 0.8, -18), v(-10, 14, -21), v(-9.5, 40, -18), v(-7, 52, -12)];
    return new THREE.CatmullRomCurve3([start, ...mid, end], false, "centripetal");
  }, [axis, rig]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 90, 0.34, 8), [curve]);
  if (grow <= 0) return null;
  geo.setDrawRange(0, Math.floor(90 * Math.min(1, grow)) * 8 * 6);
  const dots = pulse === null ? [] : [0, 0.25, 0.5, 0.75];
  return (
    <group>
      <mesh geometry={geo} material={mats.cable} castShadow />
      {dots.map((d) => {
        const u = (((pulse ?? 0) + d) % 1 + 1) % 1;
        const p = curve.getPointAt(u);
        const s = Math.sin(u * Math.PI) ** 0.3;
        return (
          <mesh key={d} position={p} scale={s}>
            <sphereGeometry args={[1.05, 20, 14]} />
            <meshBasicMaterial color={C[axis]} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Controller: React.FC<{
  rig: Rig;
  mats: Mats;
  /** 0..1 arrival of the cabinet and cables. */
  grow: number;
  /** Signal travel along the X cable, null when idle. Negative runs back. */
  pulse: number | null;
}> = ({ rig, mats, grow, pulse }) => {
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SW;
    c.height = SH;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return { canvas: c, texture: t };
  }, []);
  drawScreen(canvas.getContext("2d")!, rig);
  texture.needsUpdate = true;
  const k = Math.min(1, grow * 2.5);
  if (k <= 0) return null;
  const e = 1 - Math.pow(1 - k, 3);
  return (
    <group>
      <group position={[CTRL[0], CTRL[1] * e - 26 * (1 - e), CTRL[2]]} rotation={[0, YAW, 0]}>
        <Box size={[19, 24, 3]} mat={mats.body} r={0.9} />
        <Box size={[16.8, 14.8, 0.4]} at={[0, 3.4, 1.5]} mat={mats.dark} r={0.18} />
        <mesh position={[0, 3.4, 1.74]}>
          <planeGeometry args={[16, 14]} />
          <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
        {(["x", "y", "z"] as const).map((a, i) => (
          <Box key={a} size={[2.6, 1.9, 0.6]} at={[-6.4 + i * 3.4, -8, 1.6]} mat={mats[a]} r={0.25} />
        ))}
        <Cyl r={1.7} h={1} at={[6, -8, 1.8]} axis="z" mat={mats.x} />
        <Cyl r={1.1} h={16} at={[0, -10.6, -1]} mat={mats.iron} />
        <Box size={[13, 1, 9]} at={[0, -18.1, -1]} mat={mats.iron} r={0.3} />
      </group>
      {(["x", "y", "z"] as const).map((a) => (
        <Cable
          key={a}
          axis={a}
          rig={rig}
          mats={mats}
          grow={(grow - 0.35) / 0.65}
          pulse={a === "x" ? pulse : null}
        />
      ))}
    </group>
  );
};
