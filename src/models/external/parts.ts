import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BoxGeometry } from 'three';
import type { Parts } from '../electronics/geometry';

export type Finish = 'polymer' | 'steel' | 'label' | 'gold' | 'frame' | 'rubber';
export type Batch = Parts<Finish>;
export function block(x: number, y: number, z: number, r = 0) {
  return r ? new RoundedBoxGeometry(x, y, z, 1, r) : new BoxGeometry(x, y, z);
}
