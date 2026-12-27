/** The single 3D canvas that every scene of the film shares. */
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { H, W } from "../camera";
import { cutShotAt, ramp, rigAt, SWAP } from "../rig";
import { C } from "../theme";
import { at, S, within } from "../timeline";
import { Chips } from "./Chips";
import { Controller } from "./Controller";
import { Camera, Lights, Studio, useMats } from "./kit";
import { Machine } from "./Machine";
import { CadPart, HeroPart, PartField, Stock } from "./Workpiece";

/** Soft contact shadow that grounds the machine. */
const Contact: React.FC<{ size: [number, number]; at: [number, number] }> = ({ size, at: p }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d")!;
    const r = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    r.addColorStop(0, "rgba(18,26,30,0.62)");
    r.addColorStop(0.55, "rgba(18,26,30,0.26)");
    r.addColorStop(1, "rgba(18,26,30,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[p[0], 0.02, p[1]]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
};

/** Signal pulses on the X cable: out during d2, back during d5. */
export const pulseAt = (f: number): number | null => {
  if (f >= at("d2", 24) && f < at("d3", 6)) return (f - at("d2")) / 60;
  if (f >= at("d5", 8) && f < S.cut) return -(f - at("d5")) / 60;
  return null;
};

const Content: React.FC<{ frame: number }> = ({ frame }) => {
  const mats = useMats();
  const rig = useMemo(() => rigAt(frame), [frame]);
  const result = frame >= S.result && frame < S.end;
  const shot = cutShotAt(frame);
  const hook = frame < S.what;
  const close = shot !== null;
  const cad =
    ramp(frame, at("c1", 6), at("c1", 24)) * (1 - ramp(frame, at("c4", -22), at("c4", -8)));

  if (result) {
    const turn = 0.5 - ((frame - S.result) / 30) * 0.22 * (1 - ramp(frame, at("r2", -20), at("r2", 10)));
    const spread = ramp(frame, at("r2", 0), at("r2", 62), (t) => t);
    return (
      <>
        <Studio />
        <Camera frame={frame} />
        <ambientLight intensity={0.7} />
        <Lights
          focus={spread > 0 ? [0, 0, -40 * Math.min(1, spread * 3)] : [0, 0, 0]}
          span={11 + 110 * Math.min(1, spread * 3)}
        />
        <Floor />
        <HeroPart angle={turn} />
        {frame >= at("r2") ? <PartField reveal={spread} angle={turn} /> : null}
      </>
    );
  }

  return (
    <>
      <Studio />
      <Camera frame={frame} />
      <ambientLight intensity={0.7} />
      <Lights focus={close ? [0, 14, 0] : [0, 16, 0]} span={close ? 15 : 46} />
      <Floor />
      <Contact size={[58, 66]} at={[0, -2]} />
      <Machine rig={rig} mats={mats} frame={frame}>
        <group>
          <Stock cut={rig.cut} opacity={frame >= S.code && frame < S.cut && !shot ? rig.stock * (1 - rig.xray * 0.85) : 1} />
          <CadPart opacity={cad} />
        </group>
      </Machine>
      {hook || frame >= S.end ? null : (
        <Controller
          rig={rig}
          mats={mats}
          grow={close ? 1 : ramp(frame, SWAP + 4, within("w3", 0.8))}
          pulse={pulseAt(frame)}
        />
      )}
      {shot ? <Chips frame={frame} since={shot.from} /> : null}
    </>
  );
};

const Floor: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[900, 900]} />
    <shadowMaterial color="#1b2a31" opacity={0.3} />
  </mesh>
);

export const World: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{ background: `linear-gradient(180deg, ${C.bgTop} 0%, ${C.bgBottom} 72%)` }}
    >
      <ThreeCanvas
        width={W}
        height={H}
        shadows="soft"
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
        camera={{ fov: 30, near: 1, far: 600 }}
      >
        <Content frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
