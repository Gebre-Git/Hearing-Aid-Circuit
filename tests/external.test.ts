import { it, expect } from 'vitest';
import { Matrix4, Vector3, Raycaster, Mesh, DoubleSide, MeshBasicMaterial } from 'three';
import { circuitData } from '../src/data/circuitData';
import { Parts } from '../src/models/electronics/geometry';
import { addBattery } from '../src/models/external/battery';
import { addSpeaker, movingSurfaces } from '../src/models/external/speaker';
import type { Finish } from '../src/models/external/parts';
import {
  cells,
  batteryAnchors,
  holder,
  speakerAnchors,
  diaphragm,
  speakerScale,
  preview,
} from '../src/models/external/spec';

it('alternates four AA cells and seats their buttons against the contact plates', () => {
  expect(cells.map((c) => c.direction)).toEqual([1, -1, 1, -1]);
  for (const [i, c] of cells.entries()) {
    expect(c.z).toBeCloseTo((i - 1.5) * holder.pitch);
    expect(c.pos.distanceTo(c.neg)).toBeCloseTo(50.5);
    expect(c.pos.x * c.direction).toBeCloseTo(holder.wallX - 0.9);
    expect(c.neg.x * c.direction).toBeCloseTo(-23.4);
  }
  expect(holder.pitch).toBeGreaterThan(2 * holder.cellRadius);
  const parts = new Parts<Finish>();
  addBattery(parts);
  const steel = parts.build().find((p) => p.finish === 'steel');
  if (!steel) throw new Error('Missing contacts');
  const mesh = new Mesh(steel.geometry, new MeshBasicMaterial({ side: DoubleSide }));
  for (const c of cells) {
    const ray = new Raycaster(c.center, new Vector3(c.direction, 0, 0));
    const hits = ray.intersectObject(mesh);
    expect(hits.some((hit) => hit.point.distanceTo(c.pos) < 0.01)).toBe(true);
    const position = steel.geometry.getAttribute('position');
    let gap = Infinity;
    for (let i = 0; i < position.count; i++) {
      const p = new Vector3().fromBufferAttribute(position, i);
      if (p.distanceTo(c.neg) < 5 && p.x * c.direction < -23.45)
        gap = Math.min(gap, -23.4 - p.x * c.direction);
    }
    expect(gap).toBeLessThan(0.15);
  }
});

it('maps both pairs of terminals independently of assembly transforms', () => {
  const pose = new Matrix4().makeRotationY(Math.PI / 2).setPosition(10, 20, 30);
  const battery = batteryAnchors(pose),
    speaker = speakerAnchors(pose, 60);
  expect(battery.pos.distanceTo(new Vector3(-16, 26, -2))).toBeLessThan(1e-6);
  expect(battery.neg.distanceTo(new Vector3(-10, 26, -2))).toBeLessThan(1e-6);
  expect(speaker.pos.distanceTo(new Vector3(15.55, 33.005, 56.4))).toBeLessThan(1e-6);
  expect(speaker.neg.distanceTo(new Vector3(4.45, 33.005, 56.4))).toBeLessThan(1e-6);
  for (const [component, destinations] of [
    [battery, ['tp_1', 'tn_1']],
    [speaker, ['E13', 'tn_19']],
  ] as const) {
    expect(
      ['pos', 'neg'].map(
        (pin) => circuitData.w.find((w) => w.fromComp === component.componentId && w.fromPin === pin)?.toPin,
      ),
    ).toEqual(destinations);
  }
});

it('keeps the diaphragm at rest on +Y and both static assemblies grounded', () => {
  expect(diaphragm.axis.toArray()).toEqual([0, 1, 0]);
  expect(diaphragm.restY).toBe(9.2);
  expect(speakerScale(40)).toBe(1);
  expect(() => speakerScale(0)).toThrow();
  expect(preview.battery.y).toBe(0);
  expect(preview.speaker.y).toBe(0);
  for (const add of [addBattery, addSpeaker]) {
    const batch = new Parts<Finish>();
    add(batch);
    const bounds = batch.build().map(({ geometry }) => {
      for (const attr of Object.values(geometry.attributes))
        expect(attr.array.every(Number.isFinite)).toBe(true);
      geometry.computeBoundingBox();
      return geometry.boundingBox;
    });
    expect(Math.min(...bounds.map((box) => box?.min.y ?? Infinity))).toBeCloseTo(0, 4);
  }
  for (const g of Object.values(movingSurfaces())) {
    g.computeBoundingBox();
    expect(g.boundingBox?.max.y).toBeGreaterThan(0);
    expect(g.getAttribute('position').array.every(Number.isFinite)).toBe(true);
  }
});
