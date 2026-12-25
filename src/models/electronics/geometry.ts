import {
  PlaneGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  LatheGeometry,
  Matrix4,
  Vector2,
  Vector3,
  TubeGeometry,
  CurvePath,
  LineCurve3,
  QuadraticBezierCurve3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Finish =
  'pvc' | 'metal' | 'epoxy' | 'enamel' | 'rubber' | `ink:${string}` | `wrap:${string}` | 'shadow';

/** Static assembly: collapse transformed parts by finish, retaining per-vertex pigments. */
export class Parts<F extends string = Finish> {
  private batches = new Map<F, BufferGeometry[]>();
  add(shape: BufferGeometry, finish: F, pigment = '#ffffff', transform?: Matrix4) {
    const g = shape.index ? shape.toNonIndexed() : shape;
    if (transform) g.applyMatrix4(transform);
    const color = new Color(pigment);
    const rgb = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute('color', new Float32BufferAttribute(rgb, 3));
    const batch = this.batches.get(finish) ?? [];
    batch.push(g);
    this.batches.set(finish, batch);
  }
  build() {
    return Array.from(this.batches, ([finish, batch]) => ({ finish, geometry: mergeGeometries(batch) }));
  }
}

export function turned(profile: [number, number][]) {
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    48,
  );
}

export function frame(a: Vector3, b: Vector3, height: number, tilt = 0) {
  const delta = b.clone().sub(a);
  if (delta.length() < 0.5 || delta.y !== 0 || !(height > 0))
    throw new RangeError('Invalid mounting dimensions');
  const origin = a.clone().lerp(b, 0.5);
  origin.y += height;
  return new Matrix4()
    .makeRotationY(Math.atan2(-delta.z, delta.x))
    .multiply(new Matrix4().makeRotationZ(tilt))
    .setPosition(origin);
}

/** Round polyline corners without moving the two terminal points. */
export function route(points: Vector3[], radius = 0.85) {
  const start = points[0],
    end = points.at(-1);
  if (!start || !end || points.length < 2 || radius <= 0) throw new RangeError('Invalid lead');
  const path = new CurvePath<Vector3>();
  let cursor = start;
  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1],
      p = points[i],
      next = points[i + 1];
    if (!p || !prev || !next) continue;
    const r = Math.min(radius, p.distanceTo(prev) * 0.45, p.distanceTo(next) * 0.45);
    const toward = (v: Vector3) => v.clone().sub(p).setLength(r).add(p);
    const a = toward(prev),
      b = toward(next);
    path.add(new LineCurve3(cursor, a));
    path.add(new QuadraticBezierCurve3(a, p, b));
    cursor = b;
  }
  path.add(new LineCurve3(cursor, end));
  return path;
}

export function lead(parts: Parts, points: Vector3[], radius = 0.225) {
  const segments = points.length > 4 ? 12 * points.length : 32;
  parts.add(new TubeGeometry(route(points), segments, radius, 12, false), 'metal');
}

export function shadow(parts: Parts, p: Vector3, width: number, depth: number) {
  parts.add(
    new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(p.x + 0.45, p.y + 0.012, p.z + 0.32),
    'shadow',
  );
}
