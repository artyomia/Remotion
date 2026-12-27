/**
 * One camera, one world. Keyframes ease from hold to hold; `cut` jumps.
 * `projector` maps a world point to screen pixels, so overlay labels and
 * drawings stay locked to the 3D scene.
 */
import { Easing, interpolate } from "remotion";
import * as THREE from "three";

export type V3 = [number, number, number];
export type Shot = { f: number; p: V3; t: V3; fov: number; cut?: boolean };

const ease = Easing.bezier(0.5, 0, 0.2, 1);

export const makeCamera = (
  shots: Shot[],
  { width, height, near, far, drift = 0.09 }: { width: number; height: number; near: number; far: number; drift?: number },
) => {
  const cameraAt = (f: number) => {
    let i = 0;
    while (i < shots.length - 1 && shots[i + 1].f <= f) i++;
    const a = shots[i];
    const b = shots[Math.min(i + 1, shots.length - 1)];
    if (b.cut || b === a || b.f === a.f) return { p: a.p, t: a.t, fov: a.fov };
    // Slow drifts run at constant speed; big moves accelerate and settle.
    const dist = Math.hypot(...a.p.map((v, q) => v - b.p[q])) + Math.hypot(...a.t.map((v, q) => v - b.t[q]));
    const k = interpolate(f, [a.f, b.f], [0, 1], {
      easing: dist / (b.f - a.f) < drift ? Easing.linear : ease,
    });
    const mix = (u: V3, v: V3) => u.map((q, n) => q + (v[n] - q) * k) as V3;
    return { p: mix(a.p, b.p), t: mix(a.t, b.t), fov: a.fov + (b.fov - a.fov) * k };
  };

  const aim = (camera: THREE.PerspectiveCamera, f: number) => {
    const c = cameraAt(f);
    camera.position.set(...c.p);
    camera.up.set(0, 1, 0);
    camera.fov = c.fov;
    camera.aspect = width / height;
    camera.near = near;
    camera.far = far;
    camera.lookAt(...c.t);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };

  const cam = new THREE.PerspectiveCamera();
  const tmp = new THREE.Vector3();
  /** Returns a projector for one frame: world units to pixels. */
  const projector = (f: number) => {
    aim(cam, f);
    const m = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    return (x: number, y: number, z: number): [number, number] => {
      tmp.set(x, y, z).applyMatrix4(m);
      return [((tmp.x + 1) / 2) * width, ((1 - tmp.y) / 2) * height];
    };
  };
  return { cameraAt, aim, projector };
};
