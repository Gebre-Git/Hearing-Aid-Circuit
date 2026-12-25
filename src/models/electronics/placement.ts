import { Vector3 } from 'three';
import { insertionPosition } from '../../data/breadboardSpec';
import type { BreadboardHoleId, CircuitComponent } from '../../types/circuit';

export function anchor(hole: BreadboardHoleId) {
  const { x, y, z } = insertionPosition(hole);
  return new Vector3(x, y, z);
}

export type Dip = Extract<CircuitComponent, { type: 'lm386' | 'opamp' }>;
export function dipPins(chip: Dip) {
  const names =
    chip.type === 'lm386'
      ? ['g1', 'inn', 'inp', 'gnd', 'out', 'vs', 'byp', 'g8']
      : ['out1', 'n1', 'p1', 'gnd', 'p2', 'n2', 'out2', 'vcc'];
  return names.map((pinId, i) => {
    const hole = chip.mounted?.find((pin) => pin.pinId === pinId)?.holeId;
    if (!hole) throw new Error('Missing DIP connection ' + pinId);
    return { pinId, number: i + 1, hole, position: anchor(hole) };
  });
}

export interface Axial {
  p1: Vector3;
  p2: Vector3;
  ohms: number;
  p1Bends?: Vector3[];
  elevation: number;
}
export interface Radial {
  pos: Vector3;
  neg: Vector3;
  /** Height of the sleeve base or disc center above the board, in mm. */
  elevation: number;
  tilt?: number;
  bend?: number;
}
