import { BoxGeometry, ExtrudeGeometry, Path, PlaneGeometry, Shape, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Parts } from './geometry';
import { dipPins, type Dip } from './placement';

function shoulder(parts: Parts, p: Vector3, side: number) {
  // Bend a stamped ribbon from the shoulder down into the narrower terminal.
  const outline = new Shape();
  outline.moveTo(-1.12, 2.42);
  outline.lineTo(-0.38, 2.42);
  outline.quadraticCurveTo(0.11, 2.42, 0.11, 1.94);
  outline.lineTo(0.11, 1.18);
  outline.lineTo(-0.11, 1.18);
  outline.lineTo(-0.11, 1.94);
  outline.quadraticCurveTo(-0.11, 2.2, -0.38, 2.2);
  outline.lineTo(-1.12, 2.2);
  outline.closePath();
  const strip = new ExtrudeGeometry(outline, {
    depth: 1.14,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 5,
  });
  strip.translate(0, 0, -0.57).rotateY((-side * Math.PI) / 2);
  parts.add(strip.translate(p.x, p.y, p.z), 'metal');
  parts.add(new BoxGeometry(0.46, 3.1, 0.23).translate(p.x, p.y - 0.31, p.z), 'metal');
}

export function addDip(parts: Parts, chip: Dip) {
  const pins = dipPins(chip);
  const center = pins.reduce((sum, p) => sum.add(p.position), new Vector3()).multiplyScalar(1 / 8);
  const { x, y, z } = center;
  for (const pin of pins) shoulder(parts, pin.position, Math.sign(pin.position.z - z));
  const dark = '#24252a';
  parts.add(new RoundedBoxGeometry(9.66, 1.68, 6.34, 2, 0.18).translate(x, y + 1.62, z), 'epoxy', dark);
  parts.add(
    new RoundedBoxGeometry(9.77, 0.13, 6.44, 1, 0.055).translate(x, y + 2.42, z),
    'epoxy',
    '#17181b',
  );
  parts.add(new RoundedBoxGeometry(9.56, 0.91, 6.25, 2, 0.11).translate(x, y + 2.88, z), 'epoxy', dark);
  // Blind recesses end on the lower molding.
  const lid = new Shape();
  lid.moveTo(-4.65, -3.02);
  lid.lineTo(4.65, -3.02);
  lid.lineTo(4.65, 3.02);
  lid.lineTo(-4.65, 3.02);
  lid.lineTo(-4.65, 0.95);
  lid.absarc(-4.65, 0, 0.95, Math.PI / 2, -Math.PI / 2, true);
  lid.closePath();
  const dot = new Path();
  dot.absarc(-3.54, -1.92, 0.42, 0, 2 * Math.PI, true);
  lid.holes.push(dot);
  const cap = new ExtrudeGeometry(lid, {
    depth: 0.42,
    bevelSize: 0.09,
    bevelThickness: 0.09,
    bevelSegments: 4,
  });
  parts.add(cap.rotateX(-Math.PI / 2).translate(x, y + 3.32, z), 'epoxy', dark);
  parts.add(
    new PlaneGeometry(6.5, 1.75).rotateX(-Math.PI / 2).translate(x + 0.32, y + 3.835, z),
    chip.type === 'lm386' ? 'ink:LM386' : 'ink:DUAL OP AMP',
  );
}
