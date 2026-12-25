import { type Matrix4, CylinderGeometry, PlaneGeometry, Vector3 } from 'three';
import { ceramicCode, resistorBands, sleeveText } from '../../utils/componentValues';
import { frame, lead, turned, type Parts } from './geometry';
import type { Axial, Radial } from './placement';

const pigment = {
  black: '#171419',
  brown: '#69321e',
  red: '#bd2117',
  orange: '#ec6119',
  yellow: '#f4ce22',
  green: '#267444',
  blue: '#2259af',
  violet: '#81408f',
  gray: '#858385',
  white: '#f6f4ea',
};

export function addResistor(parts: Parts, { p1, p2, ohms, elevation, p1Bends }: Axial) {
  const length = p1.distanceTo(p2);
  if (length < 7.6 || elevation < 1.4) throw new RangeError('Insufficient resistor clearance');
  const pose = frame(p1, p2, elevation);
  const enamel = '#e2bc8c';
  const end: [number, number][] = [
    [0, 3.16],
    [0.62, 3.16],
    [0.92, 3.11],
    [1.12, 2.98],
    [1.21, 2.77],
    [1.22, 2.41],
    [1.18, 2.16],
    [1.1, 1.92],
    [1.08, 1.76],
  ];
  const profile: [number, number][] = [
    ...end.map(([r, x]): [number, number] => [r, -x]),
    [1.08, 1.76],
    ...end.slice(0, -1).reverse(),
  ];
  parts.add(turned(profile).rotateZ(-Math.PI / 2), 'enamel', enamel, pose);
  const colors = [...resistorBands(ohms).map((color) => pigment[color]), '#bc913f'];
  colors.forEach((color, i) => {
    const x = [-2.38, -1.25, -0.14, 2.38][i] ?? 0;
    const band: [number, number][] =
      i === 0 || i === 3
        ? [
            [1.228, 2.6 * Math.sign(x)],
            [1.228, 2.41 * Math.sign(x)],
            [1.19, 2.16 * Math.sign(x)],
          ]
        : [
            [1.089, x - 0.22],
            [1.089, x + 0.22],
          ];
    if (i === 3) band.reverse();
    parts.add(turned(band).rotateZ(-Math.PI / 2), 'enamel', color, pose);
  });
  for (const side of [-1, 1]) {
    const point = (x: number, y: number) => new Vector3(side * x, y, 0).applyMatrix4(pose);
    const bends = side === -1 && p1Bends ? p1Bends : [point(length / 2, 0)];
    lead(parts, [point(3, 0), ...bends, point(length / 2, -elevation - 1.7)]);
  }
}

function radialLeads(parts: Parts, spec: Radial, pose: Matrix4, spacing: number, entry: number, negBottomY?: number) {
  for (const side of [-1, 1]) {
    const p = side === 1 ? spec.neg : spec.pos;
    const end = new Vector3((side * spacing) / 2, entry, 0).applyMatrix4(pose);
    const mid = p.clone().lerp(end, 0.55);
    mid.z += spec.bend ?? 0;
    const elevated = side === 1 && negBottomY !== undefined;
    const points = elevated
      ? [p.clone().setY(negBottomY), mid, end]
      : [p.clone().setY(p.y - 1.7), p.clone().setY(p.y + 0.7), mid, end];
    lead(parts, points, 0.2);
  }
}

export function addElectrolytic(parts: Parts, spec: Radial & { uf: number; negBottomY?: number }) {
  const { pos, neg, elevation, tilt, uf, negBottomY } = spec;
  const pose = frame(pos, neg, elevation, tilt);
  const [r, h] = uf >= 100 ? ([3.15, 11.6] as const) : ([2.45, 9] as const);
  const black = '#161821';
  radialLeads(parts, spec, pose, r * 0.85, 0.25, negBottomY);
  parts.add(
    turned([
      [0, 0],
      [r - 0.3, 0],
      [r - 0.18, 0.15],
      [r - 0.18, 0.5],
    ]),
    'rubber',
    '#302d30',
    pose,
  );
  parts.add(
    turned([
      [r - 0.38, 0.07],
      [r - 0.12, 0.08],
      [r, 0.24],
      [r, 0.62],
      [r - 0.15, 0.87],
      [r - 0.15, 1.07],
      [r, 1.32],
    ]),
    'enamel',
    black,
    pose,
  );
  parts.add(
    new CylinderGeometry(r, r, h - 1.59, 64, 1, true).translate(0, (h + 1.05) / 2, 0),
    `wrap:${sleeveText(uf)}`,
    '#ffffff',
    pose,
  );
  parts.add(
    turned([
      [r, h - 0.27],
      [r - 0.04, h - 0.12],
      [r - 0.2, h],
      [r - 0.48, h],
      [r - 0.54, h - 0.09],
      [r - 0.54, h - 0.28],
    ]),
    'enamel',
    black,
    pose,
  );
  parts.add(
    new CylinderGeometry(r - 0.48, r - 0.48, 0.15, 64).translate(0, h - 0.26, 0),
    'metal',
    '#696b73',
    pose,
  );
  // Three separated sectors leave a shallow stamped Y vent above the darker substrate.
  for (let i = 0; i < 3; i++) {
    const angle = (i * 2 * Math.PI) / 3;
    const sector = new CylinderGeometry(
      r - 0.62,
      r - 0.62,
      0.095,
      24,
      1,
      false,
      angle - Math.PI / 3,
      (2 * Math.PI) / 3,
    );
    parts.add(
      sector.translate(0.06 * Math.sin(angle), h - 0.15, 0.06 * Math.cos(angle)),
      'metal',
      '#ededf0',
      pose,
    );
  }
}

export function addCeramic(parts: Parts, spec: Radial & { nf?: number }) {
  const pose = frame(spec.pos, spec.neg, spec.elevation, spec.tilt);
  const amber = '#dd802e';
  radialLeads(parts, spec, pose, 2.54, -1.45);
  const disc = turned([
    [0, -1],
    [1.5, -1],
    [2.1, -0.88],
    [2.5, -0.57],
    [2.65, -0.2],
    [2.66, 0.21],
    [2.5, 0.58],
    [2.1, 0.91],
    [1.5, 1],
    [0, 1],
  ]).rotateX(Math.PI / 2);
  const points = disc.getAttribute('position');
  for (let i = 0; i < points.count; i++) {
    const x = points.getX(i),
      y = points.getY(i);
    points.setY(i, y * (1 + 0.02 * x) - 0.15 * Math.max(0, -y - 1) * Math.abs(x));
  }
  disc.computeVertexNormals();
  parts.add(disc, 'enamel', amber, pose);
  for (const side of [-1, 1]) {
    parts.add(
      turned([
        [0.21, -3.17],
        [0.31, -2.88],
        [0.6, -2.37],
        [0.65, -1.6],
      ]).translate(side * 1.27, 0, 0),
      'enamel',
      amber,
      pose,
    );
  }
  const code = ceramicCode(spec.nf);
  if (code)
    parts.add(new PlaneGeometry(2.45, 1.12).translate(0, 0, 1.006), `ink:${code}`, '#29201b', pose);
}
