import { ExtrudeGeometry, Shape } from 'three';
import { box, type SensorParts, solder } from './primitives';
import { chips, indicators, pcb } from './spec';

function pad(parts: SensorParts, x: number, y: number, w: number, h: number) {
  parts.add(box(w, h, 0.095, 0.04).translate(x, y, 0.05), 'metal', '#ddd8d0');
}

function comparator(parts: SensorParts) {
  const x = 4.29,
    y = 18.34;
  parts.add(box(4.91, 3.93, 1.48, 0.19).translate(x, y, 0.99), 'plastic', '#212126');
  parts.add(box(4.96, 3.97, 0.11, 0.045).translate(x, y, 0.95), 'plastic', '#15151a');
  // Stamp a shared gull-wing cross-section perpendicular to the pin row.
  const edge = new Shape();
  edge.moveTo(1.77, 1.04);
  edge.lineTo(2.07, 1.04);
  edge.quadraticCurveTo(2.34, 1.04, 2.41, 0.71);
  edge.lineTo(2.5, 0.4);
  edge.quadraticCurveTo(2.53, 0.28, 2.67, 0.28);
  edge.lineTo(3.04, 0.28);
  edge.lineTo(3.04, 0.11);
  edge.lineTo(2.67, 0.11);
  edge.quadraticCurveTo(2.41, 0.11, 2.34, 0.36);
  edge.lineTo(2.25, 0.66);
  edge.quadraticCurveTo(2.2, 0.87, 2.07, 0.87);
  edge.lineTo(1.77, 0.87);
  edge.closePath();
  const leg = new ExtrudeGeometry(edge, {
    depth: 0.39,
    bevelSize: 0.016,
    bevelThickness: 0.02,
    bevelSegments: 1,
    curveSegments: 4,
  });
  leg
    .translate(0, 0, -0.195)
    .rotateX(Math.PI / 2)
    .rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const px = x + ((i - 1.5) * pcb.pitch) / 2;
      const py = y + side * 2.79;
      pad(parts, px, py, 0.72, 1.28);
      parts.add(box(0.57, 0.94, 0.22, 0.105).translate(px, py, 0.19), 'metal', '#c6c5c3');
      parts.add(
        leg
          .clone()
          .rotateZ(side === 1 ? 0 : Math.PI)
          .translate(px, y, 0),
        'metal',
      );
    }
  }
}

function terminals(parts: SensorParts, x: number, y: number, width: number, separation: number) {
  for (const sign of [-1, 1]) {
    const py = y + (sign * separation) / 2;
    pad(parts, x, py, width + 0.24, 0.94);
    parts.add(box(width, 0.49, 0.55, 0.06).translate(x, py, 0.38), 'metal', '#dedad5');
    parts.add(box(width + 0.09, 0.52, 0.35, 0.15).translate(x, py + sign * 0.13, 0.24), 'metal', '#c4c5c6');
  }
}

/** Shared chip footprint. The photographed R1–R6 positions use dark film bodies. */
export function addChip(parts: SensorParts, x: number, y: number, kind: 'resistor' | 'capacitor') {
  terminals(parts, x, y, 1.16, 1.74);
  const ceramic = kind === 'capacitor';
  parts.add(
    box(1.14, 1.48, ceramic ? 0.72 : 0.5, 0.055).translate(x, y, ceramic ? 0.47 : 0.39),
    'plastic',
    ceramic ? '#be976e' : '#29272a',
  );
}

export const ledY = 11.02;
export function addSurfaceMounts(parts: SensorParts) {
  comparator(parts);
  for (const [x, y] of chips) {
    addChip(parts, x, y, 'resistor');
  }
  for (const { x } of indicators) {
    terminals(parts, x, ledY, 1.56, 2.71);
    parts.add(box(1.55, 2.4, 0.36, 0.05).translate(x, ledY, 0.3), 'plastic', '#e3dfce');
    parts.add(box(0.68, 0.71, 0.12).translate(x, ledY, 0.52), 'metal', '#dec489');
  }
  // Auxiliary tinned pads visible beside the capsule.
  for (const [x, y] of [
    [-6, 31.7],
    [5.9, 31.7],
    [5.9, 28.65],
  ] as const) {
    solder(parts, x, y, 0.76);
  }
}
