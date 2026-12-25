import { Box3, Line3, Matrix4, Plane, Triangle, Vector3, type BufferGeometry } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { circuitData } from '../src/data/circuitData';
import { buildCircuitParts, type AssemblyResult } from '../src/models/assembly';
import { wireMeshes } from '../src/models/wiring/geometry';
import type { Wire } from '../src/models/wiring/routes';
import { deviceMeshes } from './wireClearance';

const identity = new Matrix4();
const epsilon = 1e-6;
const target = 0.2;
interface Surface {
  geometry: BufferGeometry;
  tree: MeshBVH;
  bounds: Box3;
}
interface Gap {
  gap: number;
  severity: 'intersection' | 'contact' | 'near' | 'clear';
  at: Vector3;
}

// Lathe poles contain zero-area faces. Their undefined planes can produce false
// triangle intersections even for two components several millimeters apart.
export function surface(geometry: BufferGeometry): Surface {
  const position = geometry.getAttribute('position');
  const index = geometry.index;
  const faces: number[] = [];
  const tri = new Triangle();
  const vertex = (i: number) => (index ? index.getX(i) : i);
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const a = vertex(i),
      b = vertex(i + 1),
      c = vertex(i + 2);
    tri.setFromAttributeAndIndices(position, a, b, c);
    if (tri.getArea() > 1e-8) faces.push(a, b, c);
  }
  geometry.setIndex(faces);
  const tree = new MeshBVH(geometry);
  geometry.boundsTree = tree;
  return { geometry, tree, bounds: tree.getBoundingBox(new Box3()) };
}

function straddles(t: Triangle, face: Triangle) {
  const plane = face.getPlane(new Plane());
  const offsets = [t.a, t.b, t.c].map((p) => plane.distanceToPoint(p));
  return Math.min(...offsets) < -epsilon && Math.max(...offsets) > epsilon;
}

export function separation(a: Surface, b: Surface, limit = Infinity): Gap | undefined {
  const hit = a.tree.closestPointToGeometry(b.geometry, identity, undefined, undefined, epsilon, limit);
  if (!hit || hit.distance >= limit) return;
  const gap = hit.distance,
    at = hit.point;
  if (gap > epsilon) return { gap, at, severity: gap < target ? 'near' : 'clear' };
  // A common point or a coplanar patch alone does not establish penetration.
  const line = new Line3();
  const pierces = a.tree.bvhcast(b.tree, identity, {
    intersectsTriangles: (left, right) =>
      straddles(left, right) &&
      straddles(right, left) &&
      left.intersectsTriangle(right, line) &&
      line.distance() > epsilon,
  });
  return { gap: 0, at, severity: pierces ? 'intersection' : 'contact' };
}

const targets = new Set(['c_30 c_33', 'c_48 c_49', 'c_49 c_54', 'c_20 j_w_25']);

// Rebuild each component through the production assembly code, before finish
// batching erases owner IDs. No exceptions between different passive parts.
export function componentClearance({ plan, poses }: AssemblyResult, wires: Wire[]) {
  const objects = new Map<string, Surface[]>();
  function add(id: string, g: BufferGeometry) {
    const list = objects.get(id) ?? [];
    list.push(surface(g));
    objects.set(id, list);
  }
  for (const c of circuitData.c) {
    if (c.type === 'breadboard' || c.type === 'speaker' || c.type === 'aa_holder' || c.type === 'snd_ky038')
      continue;
    const { parts } = buildCircuitParts(plan, { ...circuitData, c: [c] });
    for (const { geometry, finish } of parts.build()) if (finish !== 'shadow') add(c.id, geometry);
  }
  deviceMeshes(poses, (name, g, pose) => {
    add(name.startsWith('KY') ? 'c_20' : name.startsWith('battery') ? 'c_70' : 'c_65', g.applyMatrix4(pose));
  });
  for (const w of wires) for (const { geometry } of wireMeshes([w])) add(w.conductor.id, geometry);
  const report: Record<string, Gap> = {};
  const entries = [...objects.entries()];
  for (const [i, [a, left]] of entries.entries())
    for (const [b, right] of entries.slice(i + 1)) {
      const key = [a, b].sort().join(' ');
      let limit = targets.has(key) ? Infinity : target;
      const wire = wires.find((w) => w.conductor.id === b);
      for (const l of left)
        for (const r of right) {
          if (Number.isFinite(limit) && !l.bounds.clone().expandByScalar(limit).intersectsBox(r.bounds))
            continue;
          const result = separation(l, r, limit);
          if (!result) continue;
          // Intentional lug, solder and splice contacts only at their own anchor.
          // The separate full-span swept tests also check beyond these joints.
          const from = wire?.conductor.from;
          if (
            wire &&
            from &&
            'compId' in from &&
            from.compId === a &&
            result.at.distanceTo(wire.from.point) < (a === 'c_65' ? 1.45 : 0.95)
          )
            continue;
          report[key] = result;
          limit = Math.max(result.gap, epsilon);
          if (result.severity === 'intersection') limit = 0;
        }
    }
  return report;
}
