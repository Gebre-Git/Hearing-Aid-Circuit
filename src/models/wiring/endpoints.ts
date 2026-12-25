import { Vector3 } from 'three';
import type { AssemblyResult } from '../assembly';
import type { BreadboardHoleId } from '../../types/circuit';
import type { ConductorNode } from '../../utils/physicalPlacement';
import { terminalStripId } from '../../utils/socketOccupancy';
import { anchor } from '../electronics/placement';
import { batteryAnchors, speakerAnchors } from '../external/spec';

export interface Terminal {
  point: Vector3;
  socket?: BreadboardHoleId;
  device?: 'battery' | 'speaker' | 'splice';
}

export function resolveTerminal({ plan, poses }: AssemblyResult, node: ConductorNode): Terminal {
  if ('holeId' in node) return { point: anchor(node.holeId), socket: node.holeId };
  const { compId, pinId } = node;
  const pin = plan.components.find((c) => c.id === compId)?.endpoints.find((p) => p.pinId === pinId);
  if (pin?.spliceAnchor) {
    const { x, y, z } = pin.spliceAnchor;
    return { point: new Vector3(x, y, z), device: 'splice' };
  }
  if (compId === 'c_27' && pin?.selectedHole) {
    const socket = pinId === 'pos' ? 'D4' : 'D5';
    if (terminalStripId(socket) !== terminalStripId(pin.selectedHole))
      throw new Error('Wrong capacitor strip');
    return { point: anchor(socket), socket };
  }
  if (pinId === 'pos' || pinId === 'neg') {
    if (compId === 'c_70') return { point: batteryAnchors(poses.c_70)[pinId], device: 'battery' };
    if (compId === 'c_65') return { point: speakerAnchors(poses.c_65)[pinId], device: 'speaker' };
  }
  throw new Error(`Unknown wire terminal ${compId}.${pinId}`);
}
