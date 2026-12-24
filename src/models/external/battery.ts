import {
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Matrix4,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import { route, turned } from '../electronics/geometry';
import { block, type Batch } from './parts';
import { batteryAnchors, cells, holder as h, seriesRouting } from './spec';

const black = '#1b1c21';
function tray(parts: Batch) {
  parts.add(block(h.width, 1.75, h.depth, 0.68).translate(0, 0.875, 0), 'polymer', black);
  for (const side of [-1, 1]) {
    parts.add(block(1.5, h.height, h.depth, 0.54).translate(side * 28.75, h.height / 2, 0), 'polymer', black);
    parts.add(block(56.3, 13, 1.38, 0.47).translate(0, 6.6, side * 30.81), 'polymer', black);
    // Side stiffeners and the thin parting bead above the base.
    parts.add(block(55.8, 0.35, 0.28, 0.12).translate(0, 1.8, side * 31.49), 'polymer', '#29292e');
    for (const x of [-19, 19]) {
      parts.add(block(2.6, 10.4, 0.65, 0.32).translate(x, 6.88, side * 31.5), 'polymer', black);
      parts.add(block(6, 2, 1.8, 0.54).translate(x, 12.1, side * 30.13), 'polymer', black);
    }
  }
  // Concave cradles cut to the AA radius, extruded along the cell axis.
  const section = new Shape();
  section.moveTo(-7.55, 1.6);
  section.lineTo(-7.55, 9);
  section.lineTo(-7.25, 9);
  section.absarc(0, 9, 7.25, Math.PI, Math.PI * 2, false);
  section.lineTo(7.55, 9);
  section.lineTo(7.55, 1.6);
  section.closePath();
  const bed = new ExtrudeGeometry(section, { depth: 51, bevelEnabled: false, curveSegments: 18 })
    .translate(0, 0, -25.5)
    .rotateY(Math.PI / 2);
  for (const { z } of cells) parts.add(bed.clone().translate(0, 0, z), 'polymer', '#101115');
  for (const z of [-h.pitch, 0, h.pitch]) {
    parts.add(block(54, 9, 0.55, 0.18).translate(0, 6, z), 'polymer', black);
    for (const x of [-17, 17]) parts.add(block(4, 2.5, 0.77, 0.29).translate(x, 11.45, z), 'polymer', black);
  }
}

function cell(parts: Batch, { direction, center, z, pos, neg }: (typeof cells)[number]) {
  // Turned profiles use local Y as the cell axis, pointing toward positive.
  const pose = new Matrix4()
    .makeRotationY(direction === 1 ? 0 : Math.PI)
    .multiply(new Matrix4().makeRotationZ(-Math.PI / 2))
    .setPosition(center);
  // Conformal ink on the gold band, centered on the upward generator.
  for (const [width, height] of [
    [4.2, 0.82],
    [0.82, 4.2],
  ] as const) {
    const arc = width / h.cellRadius;
    const mark = new CylinderGeometry(7.264, 7.264, height, 18, 1, true, -Math.PI / 2 - arc / 2, arc);
    parts.add(mark.translate(0, 18.1, 0), 'polymer', '#18181d', pose);
  }
  parts.add(
    new CylinderGeometry(h.cellRadius, h.cellRadius, 37.6, 64, 1, true).translate(0, -5.65, 0),
    'label',
    '#ffffff',
    pose,
  );
  parts.add(
    turned([
      [7.25, 13.15],
      [7.25, 23.18],
      [7.2, 23.48],
      [7.04, 23.69],
      [6.76, 23.78],
      [5.86, 23.78],
      [5.74, 23.6],
    ]),
    'gold',
    '#ffbd46',
    pose,
  );
  parts.add(
    turned([
      [5.85, -24.99],
      [6.75, -24.99],
      [7.07, -24.91],
      [7.22, -24.7],
      [7.25, -24.45],
    ]),
    'polymer',
    '#15151a',
    pose,
  );
  parts.add(
    turned([
      [5.92, 23.57],
      [5.92, 23.79],
      [5.5, 23.79],
      [5.5, 23.7],
    ]),
    'rubber',
    '#222328',
    pose,
  );
  parts.add(
    turned([
      [5.95, 23.55],
      [5.95, 23.71],
      [2.55, 23.71],
      [2.39, 23.88],
      [2.39, 24.96],
      [2.19, 25.25],
      [0, 25.25],
    ]),
    'steel',
    '#eeeeee',
    pose,
  );
  parts.add(
    turned([
      [0, -25.25],
      [4.95, -25.25],
      [5.21, -25.09],
      [5.8, -25.09],
      [5.97, -24.96],
      [5.97, -24.55],
    ]),
    'steel',
    '#dddddf',
    pose,
  );
  for (const x of [pos.x, -pos.x]) {
    parts.add(block(0.3, 10.6, 8.4, 0.14).translate(Math.sign(x) * 27.85, 9, z), 'steel', '#c5c4c3');
  }
  parts.add(
    new CylinderGeometry(2.16, 2.7, 0.6, 32)
      .rotateZ((direction * Math.PI) / 2)
      .translate(pos.x + direction * 0.3, 9, z),
    'steel',
  );
  const coil = Array.from({ length: 121 }, (_, i) => {
    const t = i / 120,
      angle = t * 8 * Math.PI,
      r = 4.24 - 1.27 * t;
    const x = 27.39 + (Math.abs(neg.x) + 0.31 - 27.39) * t;
    return new Vector3(-direction * x, 9 + r * Math.cos(angle), z + r * Math.sin(angle));
  });
  parts.add(new TubeGeometry(new CatmullRomCurve3(coil), 160, 0.31, 10), 'steel', '#eceaec');
}

function internalRouting(parts: Batch) {
  const paths = seriesRouting();
  for (const [polarity, points] of Object.entries(paths)) {
    const jacket = polarity === 'pos' ? '#38191b' : '#1d1e22';
    parts.add(new TubeGeometry(route(points, 0.9), 96, 0.55, 10), 'rubber', jacket);
    const lug = points[0];
    if (lug) parts.add(new CylinderGeometry(0.95, 0.95, 0.6, 16).rotateZ(Math.PI / 2).translate(lug.x, lug.y, lug.z), 'steel', '#c5c4c3');
  }
}

export function addBattery(parts: Batch) {
  tray(parts);
  for (const item of cells) cell(parts, item);
  for (const [x, z] of [
    [27.85, -h.pitch],
    [-27.85, 0],
    [27.85, h.pitch],
  ] as const) {
    parts.add(block(0.28, 3.6, 7.1, 0.1).translate(x, 10, z), 'steel', '#c5c4c3');
  }
  const { pos, neg } = batteryAnchors();
  for (const p of [pos, neg]) {
    parts.add(
      new CylinderGeometry(1.53, 1.72, 1.7, 24).rotateZ(-Math.PI / 2).translate(30.22, p.y, p.z),
      'rubber',
      '#18181a',
    );
    parts.add(
      new CylinderGeometry(0.93, 0.93, 1.3, 24).rotateZ(-Math.PI / 2).translate(p.x - 0.65, p.y, p.z),
      'polymer',
      p === pos ? '#cb1621' : '#101013',
    );
  }
  internalRouting(parts);
}
