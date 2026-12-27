/** Shared materials, geometry helpers and studio lighting. */
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { aim } from "../camera";
import { C } from "../theme";

export const useMats = () =>
  useMemo(() => {
    const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
    return {
      body: std({ color: C.body, roughness: 0.42, metalness: 0.02 }),
      iron: std({ color: C.castIron, roughness: 0.55, metalness: 0.25 }),
      dark: std({ color: "#262d31", roughness: 0.6, metalness: 0.2 }),
      steel: std({ color: "#b9c1c5", roughness: 0.28, metalness: 1 }),
      steelDark: std({ color: "#717b80", roughness: 0.36, metalness: 1 }),
      brass: std({ color: "#c99a3a", roughness: 0.32, metalness: 1 }),
      x: std({ color: C.x, roughness: 0.4, metalness: 0.05 }),
      y: std({ color: C.y, roughness: 0.4, metalness: 0.05 }),
      z: std({ color: C.z, roughness: 0.4, metalness: 0.05 }),
      cable: std({ color: "#23292c", roughness: 0.7, metalness: 0 }),
    };
  }, []);
export type Mats = ReturnType<typeof useMats>;

type BoxProps = {
  size: [number, number, number];
  at?: [number, number, number];
  mat: THREE.Material;
  r?: number;
  cast?: boolean;
};
export const Box: React.FC<BoxProps> = ({ size, at = [0, 0, 0], mat, r = 0.25, cast = true }) => {
  const [a, b, c] = size;
  const geo = useMemo(
    () => new RoundedBoxGeometry(a, b, c, 3, Math.min(r, a / 2.01, b / 2.01, c / 2.01)),
    [a, b, c, r],
  );
  return <mesh geometry={geo} material={mat} position={at} castShadow={cast} receiveShadow />;
};

export const Cyl: React.FC<{
  r: number;
  r2?: number;
  h: number;
  at?: [number, number, number];
  axis?: "x" | "y" | "z";
  mat: THREE.Material;
  seg?: number;
}> = ({ r, r2, h, at = [0, 0, 0], axis = "y", mat, seg = 40 }) => (
  <mesh
    position={at}
    rotation={axis === "x" ? [0, 0, -Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0]}
    material={mat}
    castShadow
    receiveShadow
  >
    <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
  </mesh>
);

/**
 * Ball screw along x. The thread is modelled as a helical groove with a lead of
 * one centimetre, so turning it moves the pattern exactly as far as the nut.
 */
export const makeScrew = (length: number, radius: number, lead = 1) => {
  const around = 28;
  const perLead = 12;
  const n = Math.round((length / lead) * perLead);
  const pos = new Float32Array((n + 1) * (around + 1) * 3);
  const idx: number[] = [];
  const prof = (u: number) => {
    // Flat land with a round groove, like a real ball screw.
    const g = Math.abs(((u % 1) + 1) % 1 - 0.5) * 2;
    return g < 0.62 ? 1 - 0.24 * Math.cos((g / 0.62) * (Math.PI / 2)) : 1;
  };
  let o = 0;
  for (let i = 0; i <= n; i++) {
    const x = -length / 2 + (i / n) * length;
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * Math.PI * 2;
      const r = radius * prof(x / lead - a / (Math.PI * 2));
      pos[o++] = x;
      pos[o++] = r * Math.cos(a);
      pos[o++] = r * Math.sin(a);
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j;
      const b = a + around + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Screw angle for a carriage displacement in centimetres (lead 1 cm). */
export const screwAngle = (cm: number) => -cm * Math.PI * 2;

/** Softbox studio used for reflections on metal. */
export const Studio: React.FC = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color("#8b979c");
    const card = (
      w: number, h: number, p: [number, number, number], power: number, tint = "#ffffff",
    ) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(tint).multiplyScalar(power),
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(...p);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    card(9, 5, [0, 9, 2], 4.2);
    card(3, 9, [-9, 3, 3], 3);
    card(2, 9, [9, 4, 1], 3.4, "#fff4e4");
    card(16, 3.4, [0, 6.4, -9], 2.6);
    card(10, 0.8, [2, 2.4, -10], 1.8);
    card(30, 30, [0, -8, 0], 0.35);
    card(5, 7, [4, 2, 10], 0.25);
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromScene(env, 0.03);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.95;
    pm.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  }, [gl, scene]);
  return null;
};

export const Lights: React.FC<{ focus: [number, number, number]; span: number }> = ({ focus, span }) => {
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight("#ffffff", 2.1);
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.06;
    l.shadow.radius = 5;
    return l;
  }, []);
  light.position.set(focus[0] - 34, focus[1] + 70, focus[2] + 42);
  light.target.position.set(...focus);
  light.target.updateMatrixWorld();
  const cam = light.shadow.camera;
  cam.left = -span;
  cam.right = span;
  cam.top = span;
  cam.bottom = -span;
  cam.near = 10;
  cam.far = 220;
  cam.updateProjectionMatrix();
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
    </>
  );
};

export const Camera: React.FC<{ frame: number }> = ({ frame }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    aim(camera, frame);
  }, [camera, frame]);
  return null;
};
