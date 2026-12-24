import { ExtrudeGeometry, Path, Shape, ShapeGeometry } from 'three';
import { turned } from '../electronics/geometry';
import { box, solder, type SensorParts } from './primitives';
import { headerAnchors, pcb } from './spec';

function outline(inset: number) {
  const edge = pcb.width / 2 - inset,
    top = pcb.height - inset,
    r = 0.26;
  const shape = new Shape();
  shape.moveTo(-edge + r, inset);
  shape.lineTo(edge - r, inset);
  shape.quadraticCurveTo(edge, inset, edge, inset + r);
  shape.lineTo(edge, top - r);
  shape.quadraticCurveTo(edge, top, edge - r, top);
  shape.lineTo(-edge + r, top);
  shape.quadraticCurveTo(-edge, top, -edge, top - r);
  shape.lineTo(-edge, inset + r);
  shape.quadraticCurveTo(-edge, inset, -edge + r, inset);
  const hole = new Path();
  hole.absarc(0, pcb.holeY, pcb.holeRadius + 0.05, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

export function addBoard(parts: SensorParts) {
  const { width, height, thickness, holeY, holeRadius, ringRadius } = pcb;
  const core = new ExtrudeGeometry(outline(0.055), {
    depth: thickness - 0.11,
    bevelThickness: 0.055,
    bevelSize: 0.055,
    bevelSegments: 2,
    curveSegments: 20,
  });
  // Keep the extruded perimeter and bevels. The textured faces replace both caps.
  const walls = core.groups.find((group) => group.materialIndex === 1);
  if (!walls) throw new Error('Missing PCB perimeter');
  core.setIndex(Array.from({ length: walls.count }, (_, i) => walls.start + i));
  parts.add(core.translate(0, 0, -thickness + 0.055), 'plastic', '#c28b78');
  for (const rear of [false, true]) {
    const face = new ShapeGeometry(outline(0.055), 32);
    if (rear) face.rotateY(Math.PI).translate(0, 0, -thickness);
    const uv = face.getAttribute('uv'),
      pos = face.getAttribute('position');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (pos.getX(i) / width + 0.5 + Number(rear)) / 2, pos.getY(i) / height);
    }
    parts.add(face, 'mask');
  }
  const ring = turned([
    [ringRadius, -0.01],
    [ringRadius, 0.045],
    [ringRadius - 0.05, 0.085],
    [holeRadius + 0.09, 0.085],
    [holeRadius, 0],
    [holeRadius, -thickness],
    [holeRadius + 0.09, -thickness - 0.085],
    [ringRadius, -thickness - 0.085],
    [ringRadius, -thickness + 0.01],
  ]);
  parts.add(ring.rotateX(Math.PI / 2).translate(0, holeY, 0), 'metal', '#e1e0d6');
}

export function addHeader(parts: SensorParts) {
  const { pinWidth, pinZ, headerY, tail, pitch, thickness } = pcb;
  const w = pinWidth / 2 - 0.025,
    bend = 0.85;
  const a = pinZ - bend,
    b = headerY - bend;
  const path = new Shape();
  path.moveTo(-thickness - 1, headerY + w);
  path.lineTo(a, headerY + w);
  path.absarc(a, b, bend + w, Math.PI / 2, 0, true);
  path.lineTo(pinZ + w, -tail + 0.23);
  path.lineTo(pinZ + w * 0.56, -tail);
  path.lineTo(pinZ - w * 0.56, -tail);
  path.lineTo(pinZ - w, -tail + 0.23);
  path.lineTo(pinZ - w, b);
  path.absarc(a, b, bend - w, 0, Math.PI / 2, false);
  path.lineTo(-thickness - 1, headerY - w);
  path.closePath();
  const pin = new ExtrudeGeometry(path, {
    depth: 2 * w,
    bevelSize: 0.025,
    bevelThickness: 0.025,
    bevelSegments: 1,
    curveSegments: 8,
  });
  pin.translate(0, 0, -w).rotateY(-Math.PI / 2);
  for (const {
    joint: { x },
  } of headerAnchors()) {
    solder(parts, x, headerY);
    parts.add(pin.clone().translate(x, 0, 0), 'metal', '#dadbe0');
    parts.add(box(pitch - 0.02, 2.52, 2.52, 0.23).translate(x, headerY, 1.32), 'plastic', '#1b1920');
    parts.add(box(1.14, 1.14, 0.1, 0.045).translate(x, headerY, 2.58), 'plastic', '#0c0c0e');
  }
}
