import { Box3, type Ray, Vector3 } from 'three';
import { circuitData } from '../data/circuitData';
import { buildPhysicalPlacement } from '../utils/physicalPlacement';

export interface ComponentPickVolume {
  id: string;
  box: Box3;
  center: Vector3;
  volume: number;
}

const vec = (p: { x: number; y: number; z: number }) => new Vector3(p.x, p.y, p.z);

/**
 * Lightweight axis-aligned picking boxes built directly from actual placement anchors.
 * Zero extra WebGL meshes or draw calls; preserves merged rendering performance.
 */
export function buildPickVolumes(): ComponentPickVolume[] {
  const plan = buildPhysicalPlacement();
  const byId = new Map(plan.components.map((p) => [p.id, p]));
  const volumes: ComponentPickVolume[] = [];

  for (const component of circuitData.c) {
    if (
      component.type === 'breadboard' ||
      component.type === 'snd_ky038' ||
      component.type === 'speaker' ||
      component.type === 'aa_holder'
    ) {
      continue;
    }
    const placement = byId.get(component.id);
    if (!placement || placement.endpoints.length === 0) continue;
    const points = placement.endpoints
      .map((e) => e.anchor ?? e.spliceAnchor)
      .filter((p): p is { x: number; y: number; z: number } => Boolean(p))
      .map(vec);
    if (points.length === 0) continue;

    const baseY = points[0]?.y ?? 9.5;
    const box = new Box3();

    if (component.type === 'lm386' || component.type === 'opamp') {
      box.setFromPoints(points);
      box.min.x -= 1.2;
      box.max.x += 1.2;
      box.min.z -= 1.2;
      box.max.z += 1.2;
      box.min.y = baseY;
      box.max.y = baseY + 4.8;
    } else if (component.type === 'resistor') {
      box.setFromPoints(points);
      box.min.x -= 1.25;
      box.max.x += 1.25;
      box.min.z -= 1.25;
      box.max.z += 1.25;
      const bodyCenterY = baseY + placement.elevationMm;
      box.min.y = placement.elevationMm > 2.8 ? bodyCenterY - 1.4 : baseY - 0.2;
      box.max.y = bodyCenterY + 1.5;
    } else if (component.type === 'capacitor') {
      const center = points
        .reduce((acc, pt) => acc.add(pt), new Vector3())
        .multiplyScalar(1 / points.length);
      const radius = component.props.capacitanceUf >= 100 ? 3.15 : 2.45;
      const height = component.props.capacitanceUf >= 100 ? 11.6 : 9.0;
      box.min.set(center.x - radius, baseY, center.z - radius);
      box.max.set(center.x + radius, baseY + placement.elevationMm + height, center.z + radius);
    } else {
      const center = points
        .reduce((acc, pt) => acc.add(pt), new Vector3())
        .multiplyScalar(1 / points.length);
      const halfSpan = Math.max(1.8, points[0] && points[1] ? points[0].distanceTo(points[1]) * 0.45 : 1.8);
      box.min.set(center.x - halfSpan, baseY, center.z - 1.6);
      box.max.set(center.x + halfSpan, baseY + placement.elevationMm + 5.0, center.z + 1.6);
    }

    const size = box.getSize(new Vector3());
    volumes.push({
      id: component.id,
      box,
      center: box.getCenter(new Vector3()),
      volume: size.x * size.y * size.z,
    });
  }

  return volumes;
}

const PICK_VOLUMES = buildPickVolumes();
const SCRATCH_HIT = new Vector3();

/**
 * Finds the closest on-board component hit by a ray, breaking ties toward the smaller body.
 */
export function pickOnBoardComponent(ray: Ray, maxDistance = Infinity): string | null {
  let bestId: string | null = null;
  let bestDist = Infinity;
  let bestVolume = Infinity;

  for (const item of PICK_VOLUMES) {
    const hit = ray.intersectBox(item.box, SCRATCH_HIT);
    if (!hit) continue;
    const dist = ray.origin.distanceTo(hit);
    if (dist > maxDistance + 1.5) continue;
    if (dist < bestDist - 0.8 || (Math.abs(dist - bestDist) <= 0.8 && item.volume < bestVolume)) {
      bestId = item.id;
      bestDist = dist;
      bestVolume = item.volume;
    }
  }

  return bestId;
}

export function getPickVolume(id: string): ComponentPickVolume | undefined {
  return PICK_VOLUMES.find((v) => v.id === id);
}
