import { Matrix4, Vector3 } from 'three';

export const holder = {
  width: 59,
  depth: 63,
  height: 14.8,
  cellRadius: 7.25,
  cellLength: 50.5,
  centerY: 9,
  pitch: 15.25,
  contactX: 27.1,
  wallX: 28,
} as const;
export const cells = ([1, -1, 1, -1] as const).map((direction, i) => {
  const z = (i - 1.5) * holder.pitch;
  const pos = new Vector3(direction * holder.contactX, holder.centerY, z);
  const neg = pos.clone().setX(pos.x - direction * holder.cellLength);
  return { direction, z, pos, neg, center: pos.clone().lerp(neg, 0.5) };
});
export const speakerDiameter = 40;
export const diaphragm = { restY: 9.2, axis: new Vector3(0, 1, 0) };
export function speakerScale(diameter: number) {
  if (!Number.isFinite(diameter) || diameter <= 0) throw new RangeError('Invalid speaker diameter');
  return diameter / speakerDiameter;
}
export const preview = { battery: new Vector3(-86, 0, 0), speaker: new Vector3(78, 0, 0) };

export function batteryAnchors(transform = new Matrix4()) {
  return {
    componentId: 'c_70',
    pos: new Vector3(32, 6, -26).applyMatrix4(transform),
    neg: new Vector3(32, 6, -20).applyMatrix4(transform),
  } as const;
}
export function speakerAnchors(transform = new Matrix4(), diameter = speakerDiameter) {
  const terminal = (z: number) =>
    new Vector3(-17.6, 8.67, z).multiplyScalar(speakerScale(diameter)).applyMatrix4(transform);
  return { componentId: 'c_65', pos: terminal(3.7), neg: terminal(-3.7) } as const;
}
