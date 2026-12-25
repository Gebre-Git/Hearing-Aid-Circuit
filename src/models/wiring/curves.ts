import { CatmullRomCurve3, CubicBezierCurve3, Vector3 } from 'three';

/** Tangent circular fillets. Subdivide only the bends, retaining exact straight spans. */
export function formed(points: Vector3[], radius: number) {
  const result: Vector3[] = [];
  points.forEach((p, i) => {
    const prev = points[i - 1],
      next = points[i + 1];
    if (!prev || !next) return result.push(p);
    const incoming = p.clone().sub(prev).normalize(),
      outgoing = next.clone().sub(p).normalize();
    const angle = incoming.angleTo(outgoing);
    if (angle < 0.001) return;
    const axis = incoming.clone().cross(outgoing).normalize();
    const scale = Math.tan(angle / 2);
    const trim = Math.min(
      radius * scale,
      p.distanceTo(prev) * (i === 1 ? 0.96 : 0.49),
      p.distanceTo(next) * (i === points.length - 2 ? 0.96 : 0.49),
    );
    const offset = incoming
      .clone()
      .cross(axis)
      .multiplyScalar(trim / scale);
    const center = p.clone().addScaledVector(incoming, -trim).sub(offset);
    const count = Math.ceil(angle / 0.18);
    for (let j = 0; j <= count; j++)
      result.push(
        offset
          .clone()
          .applyAxisAngle(axis, (angle * j) / count)
          .add(center),
      );
  });
  return result;
}

export function flex(points: Vector3[]) {
  const end = points.at(-1),
    control = points.at(-2),
    join = points.at(-3);
  if (!end || !control || !join) throw new Error('Incomplete cable');
  const curve = new CatmullRomCurve3(points.slice(0, -1));
  const n = points.length - 3;
  const path = curve.getPoints((n + 1) * 12).slice(0, n * 12);
  const tangent = curve.getTangent(n / (n + 1));
  const handle = join.distanceTo(control) * 0.55;
  const tail = new CubicBezierCurve3(join, join.clone().addScaledVector(tangent, handle), control, end);
  return path.concat(tail.getPoints(20));
}
