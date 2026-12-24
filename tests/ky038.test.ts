import { expect, it } from 'vitest';
import { Box3, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { circuitData } from '../src/data/circuitData';
import { anchor } from '../src/models/electronics/placement';
import { sensorGeometry } from '../src/models/ky038/assembly';
import { headerAnchors, pcb, previewTransform, sensorId } from '../src/models/ky038/spec';

it('keeps c_20 wiring independent of the four physical header positions', () => {
  const component = circuitData.c.find((c) => c.id === sensorId);
  expect(component?.type).toBe('snd_ky038');
  expect(component?.mounted).toBeUndefined();
  const pins = headerAnchors();
  expect(pins.map(({ label, pin }) => [label, pin])).toEqual([
    ['AO', 'ao'],
    ['G', 'gnd'],
    ['+', 'vcc'],
    ['DO', 'do'],
  ]);
  const wires = circuitData.w.filter((w) => w.fromComp === sensorId || w.toComp === sensorId);
  expect(wires).toHaveLength(3);
  expect(
    pins.map(
      ({ componentId, pin }) => wires.find((w) => w.fromComp === componentId && w.fromPin === pin)?.toPin,
    ),
  ).toEqual(['G5', 'tn_4', 'tp_3', undefined]);
  pins.forEach(({ insertion }, i) => {
    expect(insertion.x).toBeCloseTo((i - 1.5) * 2.54);
  });
});

it('transforms joints, board crossings and tips in the same local frame', () => {
  const pose = new Matrix4().makeRotationY(Math.PI / 2).setPosition(30, 14, 3);
  const rotated = headerAnchors(pose);
  for (const [i, pin] of headerAnchors().entries()) {
    for (const key of ['joint', 'insertion', 'tip'] as const) {
      const { x, y, z } = pin[key];
      expect(rotated[i]?.[key].distanceTo(new Vector3(30 + z, 14 + y, 3 - x))).toBeLessThan(1e-6);
    }
  }
  const mounted = headerAnchors(previewTransform());
  (['H4', 'H5', 'H6', 'H7'] as const).forEach((hole, i) => {
    const p = anchor(hole);
    expect(mounted[i]?.insertion.distanceTo(p)).toBeLessThan(1e-6);
    expect(mounted[i]?.tip.y).toBeCloseTo(p.y - 3.6);
  });
});

it('builds finite positive-size parts, a clear mounting bore and pin geometry at the anchors', () => {
  const { fixed, screw, lens } = sensorGeometry();
  for (const g of [...fixed, ...screw, { geometry: lens }].map((p) => p.geometry)) {
    for (const attr of Object.values(g.attributes)) expect(attr.array.every(Number.isFinite)).toBe(true);
    g.computeBoundingSphere();
    expect(g.boundingSphere?.radius).toBeGreaterThan(0);
    expect(g.boundingSphere?.radius).toBeLessThan(25);
  }
  const bounds = new Box3();
  const meshes = fixed.map(({ geometry }) => {
    geometry.computeBoundingBox();
    if (geometry.boundingBox) bounds.union(geometry.boundingBox);
    return new Mesh(geometry);
  });
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(pcb.width);
  expect(bounds.min.y).toBeCloseTo(-pcb.tail, 1);
  expect(bounds.max.y).toBeGreaterThan(pcb.height);
  const ray = new Raycaster(new Vector3(0, pcb.holeY, 12), new Vector3(0, 0, -1));
  expect(ray.intersectObjects(meshes)).toHaveLength(0);
  ray.ray.origin.x = pcb.ringRadius - 0.25;
  expect(ray.intersectObjects(meshes)[0]?.point.z).toBeGreaterThan(0);
  for (const { insertion } of headerAnchors()) {
    ray.ray.origin.set(insertion.x, insertion.y, 12);
    expect(ray.intersectObjects(meshes)[0]?.point.z).toBeCloseTo(pcb.pinZ + pcb.pinWidth / 2);
  }
});
