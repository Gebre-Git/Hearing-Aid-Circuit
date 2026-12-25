import {
  CircleGeometry,
  Curve,
  Quaternion,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import { Parts } from '../electronics/geometry';
import { coreRadius, sleeveRadius, sleeveEnd, cores, type Wire } from './routes';

// Retain the exact fillet samples used by clearance checks. Three's default
// length resampling otherwise spends most rings on the straight spans.
class Centerline extends Curve<Vector3> {
  constructor(private readonly points: Vector3[]) {
    super();
  }
  private sample(i: number) {
    const p = this.points[i];
    if (!p) throw new Error('Invalid wire sample');
    return p;
  }
  override getPointAt(t: number, target = new Vector3()) {
    return target.copy(this.sample(Math.round(t * (this.points.length - 1))));
  }
  override getTangentAt(t: number, target = new Vector3()) {
    const i = Math.round(t * (this.points.length - 1)),
      p = this.sample(i);
    const prev = this.points[i - 1],
      next = this.points[i + 1];
    target.set(0, 0, 0);
    if (prev) target.subVectors(p, prev).normalize();
    if (next) target.add(next.clone().sub(p).normalize());
    return target.normalize();
  }
}

export function wireMeshes(wires: Wire[]) {
  const parts = new Parts<'pvc' | 'metal' | 'rubber'>();
  const ranges = new Map<string, { wire: Wire; firstFace: number; count: number }[]>();
  for (const wire of wires) {
    function add(shape: BufferGeometry, finish: 'pvc' | 'metal' | 'rubber', color = '#ffffff') {
      const batch = ranges.get(finish) ?? [];
      const last = batch.at(-1);
      const count = (shape.index?.count ?? shape.getAttribute('position').count) / 3;
      if (last?.wire === wire) last.count += count;
      else batch.push({ wire, firstFace: last ? last.firstFace + last.count : 0, count });
      ranges.set(finish, batch);
      parts.add(shape, finish, color);
    }
    function tube(points: Vector3[], radius: number, finish: 'pvc' | 'metal' | 'rubber', color?: string) {
      const curve = new Centerline(points);
      add(new TubeGeometry(curve, points.length - 1, radius, 14), finish, color);
      for (const t of [0, 1]) {
        const p = curve.getPointAt(t);
        const normal = curve.getTangentAt(t).multiplyScalar(t ? 1 : -1);
        const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), normal);
        add(new CircleGeometry(radius, 14).applyQuaternion(q).translate(p.x, p.y, p.z), finish, color);
      }
    }
    tube(wire.path, wire.radius, 'pvc', wire.color);
    for (const [a, b] of cores(wire)) tube([a, b], coreRadius, 'metal');
    const { device, point: p } = wire.from;
    if (device === 'speaker')
      add(new SphereGeometry(1, 20, 12).scale(0.96, 0.44, 0.74).translate(p.x, p.y, p.z), 'metal', '#d4d4ce');
    if (device === 'splice') {
      tube([p, sleeveEnd(p)], sleeveRadius, 'rubber', '#303035');
      add(new SphereGeometry(sleeveRadius, 16, 12).translate(p.x, p.y, p.z), 'rubber', '#303035');
    }
  }
  return parts.build().map(({ geometry, finish }) => {
    geometry.userData.wireRanges = ranges.get(finish);
    return { geometry, finish, key: 'wires-' + finish };
  });
}
