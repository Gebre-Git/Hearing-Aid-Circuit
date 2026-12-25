import { Matrix4, Vector3 } from 'three';
import { circuitData } from '../data/circuitData';
import type { CircuitData } from '../types/circuit';
import { buildPhysicalPlacement, type PhysicalPlacementPlan } from '../utils/physicalPlacement';
import { Parts, shadow } from './electronics/geometry';
import { addDip } from './electronics/dip';
import { addCeramic, addElectrolytic, addResistor } from './electronics/passives';

export interface AssemblyResult {
  parts: Parts;
  componentIds: string[];
  plan: PhysicalPlacementPlan;
  poses: { c_20: Matrix4; c_65: Matrix4; c_70: Matrix4 };
}

const vec = (p: { x: number; y: number; z: number }) => new Vector3(p.x, p.y, p.z);

/** Builds merged on-board geometry directly from the approved deterministic placement plan. */
export function buildCircuitParts(
  plan: PhysicalPlacementPlan = buildPhysicalPlacement(),
  data: CircuitData = circuitData,
): AssemblyResult {
  const parts = new Parts();
  const componentIds: string[] = [];
  const byId = new Map(plan.components.map((p) => [p.id, p]));

  for (const component of data.c) {
    const placement = byId.get(component.id);
    if (!placement) throw new Error(`Missing placement for ${component.id}`);
    componentIds.push(component.id);
    if (component.id === 'c_20') {
      const gnd = vec(placement.endpoints.find((e) => e.pinId === 'gnd')?.anchor ?? { x: 0, y: 0, z: 0 });
      const vcc = vec(placement.endpoints.find((e) => e.pinId === 'vcc')?.anchor ?? { x: 0, y: 0, z: 0 });
      shadow(parts, new Vector3((gnd.x + vcc.x) / 2, gnd.y, (gnd.z + vcc.z) / 2 - 1.8), 21, 10);
      continue;
    }
    if (component.type === 'breadboard' || component.type === 'snd_ky038'
      || component.type === 'speaker' || component.type === 'aa_holder') continue;

    const anchorFor = (pinId: string) => {
      const endpoint = placement.endpoints.find((e) => e.pinId === pinId);
      const point = endpoint?.anchor ?? endpoint?.spliceAnchor;
      if (!point) throw new Error(`Missing physical anchor for ${component.id}.${pinId}`);
      return vec(point);
    };
    const midpoint = (a: Vector3, b: Vector3) => a.clone().lerp(b, 0.5);

    if (component.type === 'lm386' || component.type === 'opamp') {
      const mounted = placement.endpoints.map((e) => {
        if (!e.selectedHole) throw new Error(`Missing DIP hole for ${component.id}.${e.pinId}`);
        return { boardId: 'c_1', holeId: e.selectedHole, pinId: e.pinId };
      });
      addDip(parts, { ...component, mounted });
      const center = placement.endpoints
        .map((e) => vec(e.anchor ?? { x: 0, y: 0, z: 0 }))
        .reduce((sum, p) => sum.add(p), new Vector3())
        .multiplyScalar(1 / placement.endpoints.length);
      shadow(parts, center, 16, 12);
    } else if (component.type === 'resistor') {
      const p1 = anchorFor('p1'), p2 = anchorFor('p2');
      const elevation = placement.elevationMm;
      // The B26 leg passes under c_48 before rising beside c_54 and returning to the body axis.
      const y = p1.y + elevation;
      const elbowX = p1.x + 2.98;
      addResistor(parts, {
        p1, p2, ohms: component.props.resistance, elevation,
        ...(component.id === 'c_49' ? { p1Bends: [
          new Vector3(26.2, y, -0.4),
          new Vector3(elbowX, y, -3),
          new Vector3(elbowX, y, p1.z),
          new Vector3(elbowX, p1.y + 0.58, p1.z),
          p1.clone().setY(p1.y + 0.58),
        ] } : {}),
      });
      shadow(parts, midpoint(p1, p2), 12, 5);
    } else if (component.type === 'capacitor') {
      const pos = anchorFor('pos'), neg = anchorFor('neg');
      const splice = placement.endpoints.find((e) => e.pinId === 'neg')?.spliceAnchor;
      addElectrolytic(parts, {
        pos,
        neg: splice ? new Vector3(splice.x, pos.y, splice.z) : neg,
        uf: component.props.capacitanceUf, elevation: placement.elevationMm, bend: 0.55,
        ...(splice ? { negBottomY: splice.y } : {}),
        ...(placement.tiltRad !== 0 ? { tilt: placement.tiltRad } : {}),
      });
      shadow(parts, midpoint(pos, neg), 11, 10);
    } else if (component.type === 'ceramic') {
      const pos = anchorFor('pos'), neg = anchorFor('neg');
      addCeramic(parts, {
        pos, neg, elevation: placement.elevationMm,
        ...(component.props.nf !== undefined ? { nf: component.props.nf } : {}),
        ...(placement.tiltRad !== 0 ? { tilt: placement.tiltRad } : {}),
      });
      shadow(parts, midpoint(pos, neg), 9, 5);
    }
  }

  const poseFor = (id: 'c_20' | 'c_65' | 'c_70') => {
    const pose = byId.get(id)?.pose;
    if (!pose) throw new Error(`Missing rigid pose for ${id}`);
    return pose;
  };
  return {
    parts,
    componentIds,
    plan,
    poses: { c_20: poseFor('c_20'), c_65: poseFor('c_65'), c_70: poseFor('c_70') },
  };
}
