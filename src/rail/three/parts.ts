/** The machined parts, used both inside the railcar and in the workshop scenes. */
import * as THREE from "three";
import { ADAPTER, AXLE, axleRadius, BLOCK, LINK, PORT } from "../story";
import { box, cyl, type Geo, linkOutline, merge, slab, turned, worldUv } from "./geo";

export const axleGeo = (seg = 48) => {
  const pts: [number, number][] = [[0, -AXLE.half]];
  for (let i = 0; i <= 260; i++) {
    const x = -AXLE.half + (i / 260) * AXLE.half * 2;
    pts.push([axleRadius(x), x]);
  }
  pts.push([0, AXLE.half]);
  return turned(pts, "x", seg);
};

const hole = (x: number, r: number) => {
  const p = new THREE.Path();
  p.absarc(x, 0, r, 0, Math.PI * 2, true);
  return p;
};
const disc = (x: number, ro: number, ri: number) => {
  const s = new THREE.Shape();
  s.absarc(x, 0, ro, 0, Math.PI * 2, false);
  s.holes = [hole(x, ri)];
  return s;
};

/** Forged link, lying flat: eye axes point up. Origin at mid thickness. */
export const linkRough = (): Geo => {
  const { a, b, ra, rb, ia, ib, top } = LINK;
  const web = linkOutline(a, ra - 0.35, b, rb - 0.35);
  web.holes = [hole(a, ia), hole(b, ib)];
  const eyes = [disc(a, ra, ia), disc(b, rb, ib)].map((s) => slab(s, top * 2 - 0.04, 0.22, 48));
  // A raised rim leaves the typical forged pocket between the eyes.
  const rim = linkOutline(a, ra - 0.35, b, rb - 0.35);
  const pocket = new THREE.Path();
  const p0 = a + ra + 0.5;
  const p1 = b - rb - 0.5;
  pocket.moveTo(p0, -1.55); pocket.lineTo(p0, 1.55); pocket.lineTo(p1, 1.2); pocket.lineTo(p1, -1.2); pocket.closePath();
  rim.holes = [hole(a, ia), hole(b, ib), pocket];
  return worldUv(merge([slab(web, 1.1), slab(rim, 2.5, 0.2), ...eyes])).rotateX(-Math.PI / 2);
};

/** Cast bearing adapter: a saddle that sits on the bearing. Bore along z. */
export const adapterRough = (): Geo => {
  const { w, h, d, bore } = ADAPTER;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-bore, 0);
  s.absarc(0, 0, bore, Math.PI, 0, true);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h * 0.52);
  s.lineTo(w / 2 - 0.7, h * 0.68);
  s.lineTo(w / 2 - 0.7, h - 0.02);
  s.lineTo(-w / 2 + 0.7, h - 0.02);
  s.lineTo(-w / 2 + 0.7, h * 0.68);
  s.lineTo(-w / 2, h * 0.52);
  s.closePath();
  const lug = (x: number) => box(0.8, h * 0.5, d + 1.1, x, h * 0.27, 0);
  return worldUv(merge([slab(s, d, 0.16, 40), lug(-w / 2 + 0.36), lug(w / 2 - 0.36)]));
};

/** Air brake valve body as seen from outside. */
export const valveGeo = (): Geo => {
  const { x, y, z } = BLOCK;
  return merge([
    box(x, y, z),
    ...[-PORT.x, PORT.x].map((p) => cyl(1.35, 0.7, "y", p, y / 2 + 0.35, 0)),
    cyl(1.35, 1, "x", x / 2 + 0.5, -0.8, 0),
    cyl(2.6, 1.4, "z", 0, 0, z / 2 + 0.7),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(0.42, 0.7, "z", a * 1.7, b * 1.7, z / 2 + 1.6, 6)),
  ]);
};

/** Pin with a head, tip at y = 0. */
export const pinGeo = (r: number, len: number, seg = 48): Geo =>
  turned([[0, 0], [r - 0.18, 0], [r, 0.22], [r, len], [r + 0.62, len], [r + 0.72, len + 0.1], [r + 0.72, len + 0.75], [r + 0.6, len + 0.87], [0, len + 0.87]], "y", seg);
