import { Box3, Line3, Ray, Vector3, type BufferGeometry, type Matrix4 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import type { AssemblyResult } from '../src/models/assembly';
import { Parts } from '../src/models/electronics/geometry';
import { addBattery } from '../src/models/external/battery';
import { addSpeaker, movingSurfaces } from '../src/models/external/speaker';
import { diaphragm } from '../src/models/external/spec';
import type { Finish } from '../src/models/external/parts';
import { sensorGeometry } from '../src/models/ky038/assembly';
import { coreRadius, sleeveRadius, sleeveEnd, cores, type Wire } from '../src/models/wiring/routes';
import { BREADBOARD_SPEC as board } from '../src/data/breadboardSpec';

import { screwCenter } from '../src/models/ky038/transducers';
import { ledY } from '../src/models/ky038/smd';
import { indicators } from '../src/models/ky038/spec';

export function deviceMeshes(
  poses: AssemblyResult['poses'],
  add: (name: string, geometry: BufferGeometry, pose: Matrix4) => void,
) {
  const sensor = sensorGeometry();
  for (const { geometry, finish } of sensor.fixed) add('KY ' + finish, geometry, poses.c_20);
  for (const { geometry } of sensor.screw)
    add('KY screw', geometry.rotateZ(-0.38).translate(...screwCenter.toArray()), poses.c_20);
  for (const { x } of indicators) add('KY lens', sensor.lens.clone().translate(x, ledY, 0.82), poses.c_20);
  const battery = new Parts<Finish>(),
    speaker = new Parts<Finish>();
  addBattery(battery);
  addSpeaker(speaker);
  for (const { geometry, finish } of battery.build()) add('battery ' + finish, geometry, poses.c_70);
  for (const { geometry, finish } of speaker.build()) add('speaker ' + finish, geometry, poses.c_65);
  for (const geometry of Object.values(movingSurfaces()))
    add('cone', geometry.translate(0, diaphragm.restY, 0), poses.c_65);
}

const margin = 0.06;
function sweep(w: Wire) {
  const segments: { line: Line3; radius: number; core: boolean }[] = [];
  w.path.forEach((p, i) => {
    const prev = w.path[i - 1];
    if (prev) segments.push({ line: new Line3(prev, p), radius: w.radius, core: false });
  });
  for (const [a, b] of cores(w)) segments.push({ line: new Line3(a, b), radius: coreRadius, core: true });
  if (w.from.device === 'splice')
    segments.push({
      line: new Line3(w.from.point, sleeveEnd(w.from.point)),
      radius: sleeveRadius,
      core: false,
    });
  return segments.map((segment) => ({
    ...segment,
    bounds: new Box3().setFromPoints([segment.line.start, segment.line.end]).expandByScalar(segment.radius),
  }));
}

export function clearance(assembly: AssemblyResult, wires: Wire[]) {
  const hits = new Map<string, { gap: number; at: number[] }>();
  const hit = (key: string, gap: number, p: Vector3) => {
    if (gap < (hits.get(key)?.gap ?? 0))
      hits.set(key, { gap: +gap.toFixed(4), at: p.toArray().map((n) => +n.toFixed(2)) });
  };
  const obstacles: { name: string; tree: MeshBVH }[] = [];
  function add(name: string, geometry: BufferGeometry, pose?: Matrix4) {
    if (pose) geometry.applyMatrix4(pose);
    obstacles.push({ name, tree: new MeshBVH(geometry) });
  }
  const { poses, parts } = assembly;
  for (const { geometry, finish } of parts.build()) if (finish !== 'shadow') add(finish, geometry);
  deviceMeshes(poses, add);
  const ray = new Ray(),
    near = new Vector3(),
    other = new Vector3();
  const bounds = new Box3(
    new Vector3(-board.length / 2, 0, -board.width / 2),
    new Vector3(board.length / 2, board.topY, board.width / 2),
  );
  const paths = wires.map((w) => ({ w, segments: sweep(w) }));
  for (const [i, { w, segments }] of paths.entries()) {
    const id = w.conductor.id;
    for (const { line, radius, core, bounds: segmentBox } of segments) {
      const { start, end } = line;
      ray.set(start, line.delta(new Vector3()).normalize());
      const length = line.distanceSq();
      const box = segmentBox.clone().expandByScalar(margin);
      hit(id + ' floor', box.min.y, start);
      if (!core && bounds.intersectsBox(box)) hit(id + ' plastic', box.min.y - board.topY, start);
      for (const prev of paths.slice(0, i))
        for (const s of prev.segments) {
          if (!box.intersectsBox(s.bounds)) continue;
          // Clamp the half-line result to the end of this finite span.
          ray.distanceSqToSegment(s.line.start, s.line.end, near, other);
          if (near.distanceToSquared(start) > length) {
            near.copy(end);
            s.line.closestPointToPoint(end, true, other);
          }
          hit(id + ' ' + prev.w.conductor.id, near.distanceTo(other) - radius - s.radius - margin, near);
        }
      for (const { name, tree } of obstacles) {
        tree.shapecast({
          intersectsBounds: (bound) => box.intersectsBox(bound),
          intersectsTriangle: (tri) => {
            // Include through-face intersections as well as edge and endpoint distances.
            const crossing = ray.intersectTriangle(tri.a, tri.b, tri.c, false, near);
            const d =
              crossing && crossing.distanceToSquared(start) <= length
                ? 0
                : tri.closestPointToSegment(line, other, near);
            if (d >= radius + margin) return false;
            // Only the immediate mating surface at each terminal may touch.
            const distance = near.distanceTo(w.from.point);
            if (w.from.device === 'splice' && name === 'metal' && distance < 0.85) return false;
            if (w.from.device === 'battery' && name.startsWith('battery ') && distance < 0.8) return false;
            if (w.from.device === 'speaker' && name === 'speaker steel' && distance < 1.42) return false;
            hit(id + ' ' + name, d - radius - margin, near);
            return false;
          },
        });
      }
    }
  }
  return Object.fromEntries(hits);
}
