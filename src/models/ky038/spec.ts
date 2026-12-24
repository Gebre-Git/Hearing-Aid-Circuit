import { Matrix4, Vector3 } from 'three';
import { BREADBOARD_SPEC } from '../../data/breadboardSpec';
import type { Ky038Pin } from '../../types/circuit';
import { anchor } from '../electronics/placement';

/** Local origin at the lower center of the red face. +Y toward the mic, +Z out of the face. */
export const pcb = {
  width: 14.6,
  height: 34,
  thickness: 1.25,
  holeY: 8.9,
  holeRadius: 1.7,
  ringRadius: 2.7,
  pitch: BREADBOARD_SPEC.pitchMm,
  headerY: 1.85,
  pinZ: 3.8,
  pinWidth: 0.6,
  tail: 6,
  clearance: 2.4,
  trimX: -4.28,
  trimY: 17.9,
  trimDepth: 9.7,
  micRadius: 4.8,
  micLength: 6.65,
  micTilt: 0.2,
} as const;

export const sensorId = 'c_20';
export const header = [
  { label: 'AO', pin: 'ao' },
  { label: 'G', pin: 'gnd' },
  { label: '+', pin: 'vcc' },
  { label: 'DO', pin: 'do' },
] as const satisfies readonly { label: string; pin: Ky038Pin | 'do' }[];

/** The board-plane crossing and tip are mechanical anchors, not wire destinations. */
export function headerAnchors(transform = new Matrix4()) {
  return header.map(({ label, pin }, i) => {
    const x = (i - 1.5) * pcb.pitch;
    const point = (y: number, z: number) => new Vector3(x, y, z).applyMatrix4(transform);
    return {
      componentId: sensorId,
      label,
      pin,
      joint: point(pcb.headerY, -pcb.thickness),
      insertion: point(-pcb.clearance, pcb.pinZ),
      tip: point(-pcb.tail, pcb.pinZ),
    };
  });
}

/** Preview only. H4–H7 face the J edge, clear of the DIP and the channel. */
export function previewTransform() {
  const center = anchor('H4').lerp(anchor('H7'), 0.5);
  return new Matrix4().makeTranslation(center.x, center.y + pcb.clearance, center.z - pcb.pinZ);
}

export const chips = [
  [-5.94, 25.65, 'R4'],
  [-3.68, 25.65, 'R3'],
  [3.68, 25.65, 'R2'],
  [5.94, 25.65, 'R1'],
  [5.94, 6.27, 'R5'],
  [-5.94, 6.27, 'R6'],
] as const;
export const indicators = [
  { name: 'LED1', x: 5.86 },
  { name: 'LED2', x: -5.86 },
] as const;
export const vias = [
  [1.12, 24.85],
  [1.58, 15.6],
  [-0.97, 14.98],
  [-1.02, 20.64],
  [0.35, 30.29],
  [-3.41, 8.2],
  [3.48, 13.1],
] as const;
