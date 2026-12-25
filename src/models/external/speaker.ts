import {
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { route, turned } from '../electronics/geometry';
import { block, type Batch } from './parts';
import { diaphragm, speakerAnchors } from './spec';

const tau = 2 * Math.PI;
function ring(radius: number, wire: number, y: number) {
  return new TorusGeometry(radius, wire, 8, 80).rotateX(Math.PI / 2).translate(0, y, 0);
}
function basket(parts: Batch) {
  const flange = new Shape();
  flange.absarc(0, 0, 20, 0, tau, false);
  function punch(x: number, z: number, r: number) {
    const path = new Path();
    path.absarc(x, -z, r, 0, tau, true);
    flange.holes.push(path);
  }
  punch(0, 0, 16.35);
  for (const x of [-1, 1]) for (const z of [-1, 1]) punch(x * 12.97, z * 12.97, 1.03);
  const rim = new ExtrudeGeometry(flange, {
    depth: 0.54,
    bevelSize: 0.075,
    bevelThickness: 0.075,
    bevelSegments: 2,
    curveSegments: 36,
  });
  parts.add(rim.rotateX(-Math.PI / 2).translate(0, 14, 0), 'frame', '#b9b8b7');
  parts.add(ring(19.76, 0.17, 14.58), 'frame');
  parts.add(
    turned([
      [15.55, 14.15],
      [15.95, 12.53],
      [16.47, 12.53],
      [16.94, 14.14],
      [16.94, 14.48],
      [15.55, 14.48],
      [15.55, 14.15],
    ]),
    'frame',
    '#a7a8ac',
  );
  // Six pressed ribs with rolled side edges and open ventilation windows.
  const profile = [
    [9, 6.15],
    [9.56, 6.15],
    [16.36, 12.68],
    [15.7, 12.91],
    [9, 6.15],
  ].map(([r, y]) => new Vector2(r, y));
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    parts.add(new LatheGeometry(profile, 9, a - 0.19, 0.38), 'frame', '#bdbec0');
    for (const angle of [a - 0.19, a + 0.19]) {
      const point = (r: number, y: number) => new Vector3(Math.sin(angle) * r, y, Math.cos(angle) * r);
      parts.add(
        new TubeGeometry(route([point(9.3, 6.2), point(16.03, 12.72)]), 1, 0.3, 10),
        'frame',
        '#bebec1',
      );
    }
  }
  parts.add(
    turned([
      [0, 0.27],
      [6.5, 0.27],
      [6.86, 0.05],
      [7.07, 0],
      [8.28, 0],
      [8.42, 0.11],
      [8.74, 0.11],
      [8.86, 0],
      [9.42, 0],
      [9.85, 0.24],
      [9.85, 1.16],
      [9.64, 1.36],
      [0, 1.36],
    ]),
    'frame',
  );
  parts.add(ring(8.57, 0.14, 0.14), 'frame', '#acacac');
  parts.add(new CylinderGeometry(9.56, 9.56, 4.05, 64).translate(0, 3.35, 0), 'rubber', '#38383c');
  parts.add(
    turned([
      [0, 5.3],
      [9.83, 5.3],
      [10.03, 5.47],
      [10.03, 6.39],
      [9.73, 6.61],
      [0, 6.61],
    ]),
    'frame',
    '#d8d6cf',
  );
  parts.add(new CylinderGeometry(4.4, 4.4, 2.7, 48).translate(0, 7.94, 0), 'rubber', '#282121');

  const spider: [number, number][] = [[4.4, 8.9]];
  for (let i = 1; i <= 32; i++) spider.push([4.4 + (5 * i) / 32, 8.55 + 0.29 * Math.cos((i * Math.PI) / 4)]);
  parts.add(turned(spider.reverse()), 'rubber', '#74512d');
}

/** Exact lathe profile of the moving paper cone, shared by attachment math and geometry. */
function coneProfile(): [number, number][] {
  const profile: [number, number][] = [
    [13.59, 14.43],
    [13.46, 14.61],
    [12.97, 14.53],
  ];
  for (let i = 0; i <= 70; i++) {
    const t = i / 70;
    profile.push([12.92 - 8.8 * t, 14.5 - 5.3 * t + 0.055 * Math.cos((i * Math.PI) / 5)]);
  }
  profile.push([4.1, 8.95], [13.59, 14.43]);
  return profile;
}

/** Height of the cone surface at a given radius, in speaker-local mm. */
export function coneSurfaceY(radius: number): number {
  const profile = coneProfile();
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1],
      b = profile[i];
    if (!a || !b) continue;
    if ((radius <= a[0] && radius >= b[0]) || (radius >= a[0] && radius <= b[0])) {
      const t = (radius - a[0]) / (b[0] - a[0]);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  throw new RangeError('Radius outside cone profile');
}

/** Braid ends sit 0.12 mm into the cone surface so the strands visibly meet the diaphragm. */
export function braidEndpoints(): [Vector3, Vector3] {
  const { pos, neg } = speakerAnchors();
  return [pos.z, neg.z].map((z) => {
    const targetZ = z * 0.54;
    return new Vector3(-6.4, coneSurfaceY(Math.hypot(6.4, targetZ)) - 0.12, targetZ);
  }) as [Vector3, Vector3];
}

function terminals(parts: Batch) {
  const { pos, neg } = speakerAnchors();
  parts.add(block(7.8, 1.06, 12.4, 0.26).translate(-15.3, 7.7, 0), 'polymer', '#5c3020');
  // A folded central tang carries the insulating strip under the flange.
  parts.add(block(0.58, 4.6, 2.25, 0.16).translate(-16.18, 10.51, 0), 'frame');
  parts.add(block(2.4, 0.26, 1.92, 0.1).translate(-15.21, 8.34, 0), 'frame');
  parts.add(new CylinderGeometry(0.57, 0.57, 1.67, 20).translate(-14.72, 7.81, 0), 'steel');
  for (const [point, end] of [
    [pos, braidEndpoints()[0]],
    [neg, braidEndpoints()[1]],
  ] as const) {
    const z = point.z;
    if (!end) throw new Error('Missing braid endpoint');
    parts.add(block(5.4, 0.44, 2.7, 0.16).translate(-16.1, 8.45, z), 'steel', '#d5d3c7');
    parts.add(new CylinderGeometry(0.87, 0.87, 1.96, 24).translate(-14.42, 7.88, z), 'steel');
    parts.add(block(3.25, 0.33, 1.68).translate(-13.1, 7.03, z), 'frame', '#bdb6aa');
    parts.add(block(0.96, 0.22, 0.82, 0.08)
      .rotateZ(Math.atan(5.3 / 8.8))
      .rotateY(Math.atan2(-end.z, end.x))
      .translate(end.x, end.y - 0.14, end.z), 'steel', '#d79a58');
    const braid = route([
      new Vector3(-14.42, 8.72, z),
      new Vector3(-13.25, 10.4, z),
      new Vector3(-10.4, 9.6, z),
      end.clone().setY(end.y - 0.19),
    ]);
    for (const phase of [0, Math.PI]) {
      const strand = Array.from({ length: 91 }, (_, i) => {
        const t = i / 90,
          a = phase + t * 9 * tau;
        const tangent = braid.getTangentAt(t);
        const u = new Vector3(-tangent.y, tangent.x, 0).normalize();
        const v = tangent.cross(u);
        return braid
          .getPointAt(t)
          .addScaledVector(u, 0.113 * Math.cos(a))
          .addScaledVector(v, 0.113 * Math.sin(a));
      });
      parts.add(new TubeGeometry(new CatmullRomCurve3(strand), 110, 0.114, 7), 'steel', '#d79a58');
    }
  }
  for (const angle of [0, Math.PI / 2]) {
    parts.add(block(1.96, 0.04, 0.39).rotateY(angle).translate(-17.5, 8.25, 1.01), 'polymer', '#f2dfc3');
  }
}

export function addSpeaker(parts: Batch) {
  basket(parts);
  terminals(parts);
  const surround: [number, number][] = [
    [17.15, 14.6],
    [17.15, 14.96],
    [16.42, 14.96],
  ];
  for (let i = 0; i <= 24; i++) {
    const a = (Math.PI * i) / 24;
    surround.push([14.95 + 1.48 * Math.cos(a), 14.57 + 1.46 * Math.sin(a)]);
  }
  surround.push([13.12, 14.48], [13.12, 14.09], [13.7, 14.09], [14.95, 14.62], [16.13, 14.31], [17.15, 14.6]);
  parts.add(turned(surround), 'rubber', '#232329');
  parts.add(ring(16.8, 0.1, 14.94), 'rubber', '#37373c');
}

// Both moving meshes share the same local origin on the voice coil.
export function movingSurfaces() {
  const cone = coneProfile();
  const dome: [number, number][] = [
    [4.95, 9.58],
    [4.77, 9.79],
  ];
  for (let i = 0; i <= 24; i++) {
    const a = (Math.PI * i) / 48;
    dome.push([4.66 * Math.cos(a), 9.68 + 2.87 * Math.sin(a)]);
  }
  return {
    cone: turned(cone).translate(0, -diaphragm.restY, 0),
    cap: turned(dome).translate(0, -diaphragm.restY, 0),
  };
}
