/** The single 3D canvas that every scene of the film shares. */
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Lights, Studio, useMats } from "../../cnc/three/kit";
import { aim } from "../camera";
import { night } from "../story";
import { R } from "../theme";
import { H, S, W } from "../timeline";
import { Car } from "./Car";
import { Fit } from "./Fit";
import { Lathe } from "./Lathe";
import { Mill } from "./Mill";
import { Rough } from "./Rough";
import { Section } from "./Section";

const Camera: React.FC<{ frame: number }> = ({ frame }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => aim(camera, frame), [camera, frame]);
  return null;
};

const Floor: React.FC<{ opacity: number }> = ({ opacity }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <planeGeometry args={[1200, 900]} />
    <shadowMaterial color="#1b2a31" opacity={opacity} />
  </mesh>
);

type Look = { focus: [number, number, number]; span: number };
const LOOK: Record<string, Look> = {
  car: { focus: [0, 10, 0], span: 62 },
  lathe: { focus: [2, 12, 0], span: 40 },
  mill: { focus: [0, 18, 0], span: 40 },
  section: { focus: [0, 3, 0], span: 14 },
  rough: { focus: [0, 3, 0], span: 21 },
  fit: { focus: [0, 5, 0], span: 21 },
};

const Content: React.FC<{ frame: number }> = ({ frame }) => {
  const mats = useMats();
  const scene =
    frame < S.lathe || frame >= S.back ? "car"
      : frame < S.mill ? "lathe"
        : frame < S.section ? "mill"
          : frame < S.rough ? "section"
            : frame < S.fit ? "rough" : "fit";
  const look = LOOK[scene];
  return (
    <>
      <Studio />
      <Camera frame={frame} />
      <ambientLight intensity={0.7} />
      <Lights focus={look.focus} span={look.span} />
      <Floor opacity={0.3 * (1 - night(frame))} />
      {scene === "car" ? <Car frame={frame} /> : null}
      {scene === "lathe" ? <Lathe frame={frame} mats={mats} /> : null}
      {scene === "mill" ? <Mill frame={frame} mats={mats} /> : null}
      {scene === "section" ? <Section frame={frame} mats={mats} /> : null}
      {scene === "rough" ? <Rough frame={frame} mats={mats} /> : null}
      {scene === "fit" ? <Fit frame={frame} mats={mats} /> : null}
    </>
  );
};

export const World: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${R.dayTop} 0%, ${R.dayBottom} 72%)` }}>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${R.nightTop} 0%, ${R.nightBottom} 78%)`, opacity: night(frame) }} />
      <ThreeCanvas
        width={W}
        height={H}
        shadows="soft"
        gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02 }}
        camera={{ fov: 30, near: 1, far: 900 }}
      >
        <Content frame={frame} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
