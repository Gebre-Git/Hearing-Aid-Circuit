import { BoxGeometry, CylinderGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Parts, turned } from '../electronics/geometry';
import { pcb } from './spec';

export type SensorFinish = 'mask' | 'metal' | 'plastic' | 'aluminum' | 'foam';
export type SensorParts = Parts<SensorFinish>;

export function box(w: number, h: number, d: number, r = 0) {
  return r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d);
}
export function barrel(r: number, length: number) {
  return new CylinderGeometry(r, r, length, 32).rotateX(Math.PI / 2);
}

/** Rounded through-hole meniscus, exposed lead end and a tinned land. */
export function solder(parts: SensorParts, x: number, y: number, scale = 1) {
  const fillet = turned([
    [0, 0],
    [0.91, 0],
    [0.91, 0.065],
    [0.72, 0.12],
    [0.5, 0.29],
    [0.36, 0.57],
    [0.28, 0.61],
    [0, 0.61],
  ]);
  parts.add(
    fillet
      .scale(scale, scale, scale)
      .rotateX(-Math.PI / 2)
      .translate(x, y, -pcb.thickness),
    'metal',
    '#d9d6d0',
  );
  parts.add(barrel(0.77 * scale, 0.08).translate(x, y, 0.035), 'metal', '#e3dcd3');
}
