/**
 * A covered hopper on its track, about 1 unit = 20 cm. It can be painted, or
 * seen through: the scanner plane at x = scan splits the two.
 */
import { useThree } from "@react-three/fiber";
import React, { useMemo } from "react";
import * as THREE from "three";
import { glow, GO, home, type Kind, lift, night, ramp, scanX, settle, trainX } from "../story";
import { R } from "../theme";
import { S } from "../timeline";
import { box, cyl, type Geo, merge, noiseTexture, polygon, slab, turned, worldUv } from "./geo";
import { adapterRough, axleGeo, linkRough, pinGeo, valveGeo } from "./parts";

export const AXLE_Y = 3.6;
export const TRUCK_X = 25;
export const WHEELBASE = 4.4;
const TREAD = 2.5;
const RAIL_Z = 3.75;
const AXLE_SCALE = 11.5 / 40;
const JOURNAL_Z = 5.16;
const CAR_PITCH = 83;

const slopeY = (x: number) => (Math.abs(x) < 21 ? 6.6 : 6.6 + ((Math.abs(x) - 21) * 9.4) / 13);

const buildBody = () => {
  const paint: Geo[] = [];
  paint.push(slab(polygon([[-34, 24.2], [-34, 16], [-21, 6.6], [21, 6.6], [34, 16], [34, 24.2]]), 14));
  for (let x = -32; x <= 32; x += 4) {
    const y0 = slopeY(x) + 0.2;
    for (const z of [-7.25, 7.25]) paint.push(box(0.55, 23.8 - y0, 0.5, x, (23.8 + y0) / 2, z));
  }
  for (const z of [-7.1, 7.1]) {
    paint.push(box(75, 1.1, 0.8, 0, 6.2, z), box(69, 0.9, 1, 0, 24.1, z));
  }
  // Slope sheets end over a small platform at each end.
  for (const s of [-1, 1]) {
    paint.push(box(5.6, 0.45, 14.4, s * 34.9, 5.9, 0), box(17, 5.2, 0.8, s * -14, 18.6, s * 7.2));
    for (const z of [-6.7, 6.7]) {
      paint.push(box(0.6, 10.2, 0.6, s * 33.7, 11.2, z));
      paint.push(box(0.45, 11.6, 0.45, s * 29.7, 10.4, z, [0, 0, -s * 0.72]));
    }
    paint.push(box(0.6, 0.6, 13.6, s * 33.7, 16, 0));
  }
  // Roof, running board and hatches.
  paint.push(
    slab(polygon([[-7.4, 24.4], [-5.6, 25.5], [5.6, 25.5], [7.4, 24.4]]), 68.6).rotateY(Math.PI / 2),
    box(70, 0.25, 2.2, 0, 26.2, 0),
  );
  for (const x of [-27, -18, -9, 0, 9, 18, 27]) for (const z of [-3.6, 3.6]) paint.push(cyl(1.35, 0.7, "y", x, 25.8, z, 24));
  // Discharge gates.
  for (const x of [-10.5, 0, 10.5]) {
    paint.push(slab(polygon([[x - 4.6, 6.7], [x - 1.7, 3.1], [x + 1.7, 3.1], [x + 4.6, 6.7]]), 8.4));
  }
  // Ladders at the corners.
  for (const [x, z] of [[31.6, 7.9], [-31.6, -7.9]]) {
    for (const o of [-1.3, 1.3]) paint.push(box(0.22, 17.5, 0.22, x + o, 15.6, z));
    for (let y = 8; y <= 24; y += 1.9) paint.push(box(2.6, 0.2, 0.2, x, y, z));
  }

  const iron: Geo[] = [box(77, 1.5, 2, 0, 5, 0)];
  for (const s of [-1, 1]) {
    // Coupler
    iron.push(box(3.4, 1.1, 1.2, s * 39.6, 4.9, 0), box(1.6, 1.9, 2.4, s * 41.4, 4.9, 0));
    const c = s * TRUCK_X;
    for (const z of [-JOURNAL_Z, JOURNAL_Z]) {
      const frame = slab(
        polygon(
          [[-6, 1.4], [-5, 2.5], [-2.6, 3.1], [2.6, 3.1], [5, 2.5], [6, 1.4], [6, -0.5], [5.65, -0.5], [5.65, 1.3], [3.15, 1.3],
            [3.15, -0.5], [2.4, -2], [-2.4, -2], [-3.15, -0.5], [-3.15, 1.3], [-5.65, 1.3], [-5.65, -0.5], [-6, -0.5]],
          [[[-1.75, -1.2], [-1.75, 2.1], [1.75, 2.1], [1.75, -1.2]]],
        ),
        1.3,
      );
      iron.push(frame.translate(c, AXLE_Y, z));
      for (const x of [-0.85, 0.85]) for (let i = 0; i < 5; i++) {
        iron.push(new THREE.TorusGeometry(0.55, 0.13, 6, 16).rotateX(Math.PI / 2).translate(c + x, AXLE_Y - 1 + i * 0.36, z));
      }
    }
    iron.push(box(3.2, 1.3, 11.6, c, AXLE_Y + 1.35, 0), cyl(1.7, 0.7, "y", c, AXLE_Y + 2.3, 0));
  }
  // Air tank and brake cylinder under the end platform.
  iron.push(cyl(1.5, 5.4, "z", -31.4, 8.2, 0, 28), cyl(1.2, 3.4, "x", 28.9, 7.9, -2.6, 28));
  return { paint: merge(paint), iron: merge(iron) };
};

const wheelGeo = () => {
  // Radius against axial position; the flange faces the inside of the track.
  const one = turned(
    [[0.62, -0.9], [0.95, -0.9], [0.95, -0.45], [2.05, -0.2], [2.05, -0.55], [2.78, -0.55], [2.82, -0.42], [2.56, -0.2],
      [TREAD, 0.55], [2.05, 0.55], [2.05, 0.1], [0.95, 0.15], [0.95, 0.9], [0.62, 0.9]],
    "z", 56,
  );
  const cap = [cyl(0.8, 1.25, "z", 0, 0, JOURNAL_Z), cyl(0.55, 0.3, "z", 0, 0, JOURNAL_Z + 0.75)];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    cap.push(cyl(0.14, 0.3, "z", Math.cos(a) * 0.34, Math.sin(a) * 0.34, JOURNAL_Z + 0.95, 6));
  }
  const side = [one.translate(0, 0, RAIL_Z), ...cap];
  const other = side.map((g) => g.clone().rotateY(Math.PI));
  return merge([...side, ...other]);
};

const lettering = () => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f3f6f7";
  g.font = "700 190px Saira, sans-serif";
  g.textBaseline = "middle";
  g.fillText("4207", 30, 136);
  g.fillRect(560, 72, 430, 22);
  g.fillRect(560, 116, 330, 22);
  g.fillRect(560, 160, 380, 22);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Rim-lit glass: faint where it faces you, bright at the edges. */
const ghostMaterial = (planes: THREE.Plane[]) =>
  new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(R.ghost) }, power: { value: 1 } },
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      varying vec3 vN; varying vec3 vV;
      void main() {
        #include <begin_vertex>
        #include <project_vertex>
        #include <clipping_planes_vertex>
        vN = normalize(normalMatrix * normal); vV = normalize(-mvPosition.xyz);
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      uniform vec3 color; uniform float power; varying vec3 vN; varying vec3 vV;
      void main() {
        #include <clipping_planes_fragment>
        float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(color, (0.035 + 0.24 * pow(rim, 2.2)) * power);
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    clipping: true, clippingPlanes: planes,
  });

type Home = { kind: Kind; p: [number, number, number]; r: [number, number, number]; s: number; from: [number, number, number] };
/** Every machined part in the car, and where it flies in from. */
export const PARTS: Home[] = (() => {
  const list: Home[] = [];
  const add = (kind: Kind, p: Home["p"], r: Home["r"], s: number, from: Home["from"]) => list.push({ kind, p, r, s, from });
  for (const t of [1, -1]) for (const w of [1, -1]) {
    const x = t * TRUCK_X + w * WHEELBASE;
    add("axle", [x, AXLE_Y, 0], [0, -Math.PI / 2, 0], AXLE_SCALE, [t * 10 + w * 6, 16, 62]);
  }
  add("valve", [33.2, 9.3, 1.6], [0, Math.PI / 2, 0], 0.36, [44, 26, 30]);
  for (const s of [1, -1]) add("link", [s * 9.5, 4.9, 6.1], [0, s > 0 ? 0 : Math.PI, 0], 0.46, [s * 16, 26, 44]);
  for (const t of [1, -1]) for (const w of [1, -1]) for (const z of [1, -1]) {
    add("adapter", [t * TRUCK_X + w * WHEELBASE, AXLE_Y, z * JOURNAL_Z], [0, 0, 0], 0.235, [t * 24 + w * 9, 30, z * 34 + 20]);
  }
  for (const s of [1, -1]) for (const e of [-6.2, 6.2]) add("pin", [s * 9.5 + s * e * 0.46, 3.7, 6.1], [0, 0, 0], e < 0 ? 0.42 : 0.34, [s * 6 + e, 34, 30]);
  for (const s of [1, -1]) add("pin", [s * 41.3, 3.2, 0], [0, 0, 0], 0.5, [s * 20, 36, 22]);
  return list;
})();
/** The axle that goes to the workshop. */
export const HERO = 0;

const cube = new THREE.BoxGeometry(1, 1, 1);

/** `more` adds cars behind the hero car, for a longer closing shot. */
export const Car: React.FC<{ frame: number; more?: boolean }> = ({ frame, more = false }) => {
  const gl = useThree((s) => s.gl);
  gl.localClippingEnabled = true;
  const g = useMemo(() => {
    const body = buildBody();
    return {
      ...body,
      wheel: wheelGeo(),
      paintEdges: new THREE.EdgesGeometry(body.paint, 25),
      ironEdges: new THREE.EdgesGeometry(body.iron, 25),
      part: { axle: axleGeo(40), valve: valveGeo(), link: linkRough(), adapter: adapterRough(), pin: pinGeo(1.05, 5.6, 24) } as Record<Kind, Geo>,
    };
  }, []);
  const m = useMemo(() => {
    const solid = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    const seen = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
    const std = (p: THREE.MeshStandardMaterialParameters) =>
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, clippingPlanes: [solid], clipShadows: true, ...p });
    const line = (opacity: number) =>
      new THREE.LineBasicMaterial({ color: R.ghost, transparent: true, opacity, depthWrite: false, clippingPlanes: [seen] });
    return {
      solid, seen,
      paint: std({ color: R.paint, roughness: 0.46, metalness: 0.05 }),
      iron: std({ color: "#353d42", roughness: 0.6, metalness: 0.3 }),
      wheel: std({ color: "#7d878c", roughness: 0.4, metalness: 0.85 }),
      sign: std({ map: lettering(), transparent: true, roughness: 0.6, side: THREE.FrontSide }),
      ghost: ghostMaterial([seen]),
      ghostIron: ghostMaterial([seen]),
      line: line(0.5), lineIron: line(0.4),
    };
  }, []);
  const partMats = useMemo(
    () => PARTS.map(() => ({
      solid: new THREE.MeshStandardMaterial({ color: "#8d979c", metalness: 0.8, roughness: 0.42, clippingPlanes: [m.solid] }),
      seen: new THREE.MeshStandardMaterial({ color: R.cut, metalness: 0.25, roughness: 0.42, emissive: R.cut, transparent: true, clippingPlanes: [m.seen] }),
    })),
    [m],
  );

  const shift = trainX(frame);
  const scan = scanX(frame);
  // Kept points satisfy n.x * x + d > 0.
  m.solid.constant = -(scan + shift);
  m.seen.constant = scan + shift;
  const up = lift(frame);
  const faded = 1 - 0.86 * up;
  m.ghost.uniforms.power.value = faded;
  m.ghostIron.uniforms.power.value = 0.8 * faded;
  m.line.opacity = 0.5 * faded;
  m.lineIron.opacity = 0.4 * faded;
  const dark = night(frame);
  const scanning = Math.abs(scan) < 46.5;
  const wheelAngle = -shift / TREAD;

  const body = (
    <>
      <mesh geometry={g.paint} material={m.paint} castShadow receiveShadow />
      <mesh geometry={g.iron} material={m.iron} castShadow receiveShadow />
      {[1, -1].map((s) => (
        <mesh key={s} position={[s * -14, 18.6, s * 7.63]} rotation={[0, s > 0 ? 0 : Math.PI, 0]} material={m.sign}>
          <planeGeometry args={[15, 3.75]} />
        </mesh>
      ))}
    </>
  );
  const wheels = [1, -1].flatMap((t) => [1, -1].map((w) => (
    <mesh
      key={`${t}${w}`} geometry={g.wheel} material={m.wheel} castShadow receiveShadow
      position={[t * TRUCK_X + w * WHEELBASE, AXLE_Y, 0]} rotation={[0, 0, wheelAngle]}
    />
  )));

  return (
    <group>
      <group position={[shift, 0, 0]}>
        {scan < 46.9 ? <>{body}{wheels}</> : null}
        {scan > -46.9 ? (
          <>
            <mesh geometry={g.paint} material={m.ghost} />
            <lineSegments geometry={g.paintEdges} material={m.line} />
            <mesh geometry={g.iron} material={m.ghostIron} />
            <lineSegments geometry={g.ironEdges} material={m.lineIron} />
            {[1, -1].flatMap((t) => [1, -1].map((w) => (
              <mesh key={`${t}${w}`} geometry={g.wheel} material={m.ghostIron} position={[t * TRUCK_X + w * WHEELBASE, AXLE_Y, 0]} />
            )))}
          </>
        ) : null}
        {PARTS.map((q, i) => {
          const k = home(frame, i);
          const mats = partMats[i];
          const on = glow(frame, q.kind);
          mats.seen.emissiveIntensity = 0.16;
          mats.seen.color.set("#7fa6c4").lerp(new THREE.Color(R.cut), on);
          mats.seen.emissive.set("#23465f").lerp(new THREE.Color(R.cut), on);
          const hero = i === HERO ? up : 0;
          const fade = i === HERO ? 1 : 1 - up;
          if (fade < 0.01) return null;
          mats.seen.opacity = fade;
          const p = q.p.map((v, n) => v + (q.from[n] - v) * (1 - k)) as [number, number, number];
          // Home from f1; the hero axle instead leaves for the drawing.
          p[0] += (HERO_AT[0] - q.p[0]) * hero;
          p[1] += (HERO_AT[1] - q.p[1]) * hero + Math.sin(hero * Math.PI) * 2;
          p[2] += (HERO_AT[2] - q.p[2]) * hero;
          const spin = (1 - k) * (i % 2 ? -2.6 : 2.6);
          const pop = frame < S.back ? 1 : ramp(frame, S.back + i, S.back + i + 12, settle);
          return (
            <group key={i} position={p} rotation={[q.r[0] + spin * 0.4, q.r[1] * (1 - hero) + spin, q.r[2] + spin * 0.3]} scale={q.s * Math.max(0.001, pop)}>
              <mesh geometry={g.part[q.kind]} material={mats.solid} />
              {/* Drawn after the glass, so the ghost does not wash out the colour. */}
              <mesh geometry={g.part[q.kind]} material={mats.seen} renderOrder={10} />
            </group>
          );
        })}
        {scanning ? (
          <group position={[scan, 14.5, 0]}>
            {[[0, 14.4, 21, 0.24], [0, -13.8, 21, 0.24]].map(([, y, d, t], i) => (
              <mesh key={i} geometry={cube} position={[0, y, 0]} scale={[t, t, d]}>
                <meshBasicMaterial color="#d8efff" toneMapped={false} />
              </mesh>
            ))}
            {[-10.5, 10.5].map((z) => (
              <mesh key={z} geometry={cube} position={[0, 0.3, z]} scale={[0.24, 28.4, 0.24]}>
                <meshBasicMaterial color="#d8efff" toneMapped={false} />
              </mesh>
            ))}
            <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0.3, 0]}>
              <planeGeometry args={[21, 28.4]} />
              <meshBasicMaterial color="#7cc4ff" transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} />
            </mesh>
          </group>
        ) : null}
      </group>
      {dark < 0.98
        ? (more && frame > GO ? [-5, -4, -3, -2, -1, 1] : [-1, 1]).map((s) => (
            <OtherCar key={s} x={shift + s * CAR_PITCH} show={1 - dark} geo={g} angle={wheelAngle} />
          ))
        : null}
      <Track dark={dark} fade={up} />
    </group>
  );
};
/** Where the hero axle stops for its drawing. */
export const HERO_AT: [number, number, number] = [26, 15, 34];

/** Neighbouring cars: same shape, no moving detail. They fade with daylight. */
const OtherCar: React.FC<{
  x: number; show: number; angle: number; geo: { paint: Geo; iron: Geo; wheel: Geo };
}> = ({ x, show, geo, angle }) => {
  const m = useMemo(() => {
    const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ transparent: true, ...p });
    return {
      paint: std({ color: "#6b7a84", roughness: 0.5, metalness: 0.05 }),
      iron: std({ color: "#353d42", roughness: 0.6, metalness: 0.3 }),
      wheel: std({ color: "#7d878c", roughness: 0.4, metalness: 0.85 }),
    };
  }, []);
  for (const q of Object.values(m)) {
    q.opacity = show;
    q.transparent = show < 1;
    q.needsUpdate = true;
  }
  return (
    <group position={[x, 0, 0]}>
      <mesh geometry={geo.paint} material={m.paint} castShadow={show > 0.5} receiveShadow />
      <mesh geometry={geo.iron} material={m.iron} castShadow={show > 0.5} receiveShadow />
      {[1, -1].flatMap((t) => [1, -1].map((w) => (
        <mesh key={`${t}${w}`} geometry={geo.wheel} material={m.wheel} castShadow={show > 0.5} position={[t * TRUCK_X + w * WHEELBASE, AXLE_Y, 0]} rotation={[0, 0, angle]} />
      )))}
    </group>
  );
};

const Track: React.FC<{ dark: number; fade: number }> = ({ dark, fade }) => {
  const g = useMemo(() => {
    const L = 420;
    const rails = [-RAIL_Z, RAIL_Z].flatMap((z) => [
      box(L, 0.22, 1, 0, 0.62, z), box(L, 0.4, 0.22, 0, 0.85, z), box(L, 0.24, 0.5, 0, AXLE_Y - TREAD - 0.12, z),
    ]);
    const ties: Geo[] = [];
    for (let x = -L / 2; x <= L / 2; x += 3) ties.push(box(1.25, 0.5, 13, x, 0.3, 0));
    const bed = slab(polygon([[-13, 0], [-9.6, 0.34], [9.6, 0.34], [13, 0]]), L).rotateY(Math.PI / 2);
    return { rails: merge(rails), ties: merge(ties), bed: worldUv(bed) };
  }, []);
  const m = useMemo(() => ({
    rail: new THREE.MeshStandardMaterial({ metalness: 0.9, roughness: 0.35, transparent: true }),
    tie: new THREE.MeshStandardMaterial({ roughness: 0.85, transparent: true }),
    bed: new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, bumpMap: noiseTexture(31, 7, "cast"), bumpScale: 5 }),
  }), []);
  m.rail.color.set("#8c969b").lerp(new THREE.Color("#2b5674"), dark);
  m.tie.color.set("#8a8078").lerp(new THREE.Color("#12293b"), dark);
  m.bed.color.set("#b3bbbf").lerp(new THREE.Color("#0d1f2e"), dark);
  m.rail.opacity = m.tie.opacity = m.bed.opacity = 1 - 0.8 * fade;
  return (
    <>
      <mesh geometry={g.rails} material={m.rail} castShadow receiveShadow />
      <mesh geometry={g.ties} material={m.tie} castShadow receiveShadow />
      <mesh geometry={g.bed} material={m.bed} receiveShadow />
    </>
  );
};
