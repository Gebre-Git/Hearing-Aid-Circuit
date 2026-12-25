import { it, expect } from 'vitest';
import { Matrix4, Vector3, Raycaster, Mesh, DoubleSide, MeshBasicMaterial } from 'three';
import { circuitData } from '../src/data/circuitData';
import { Parts } from '../src/models/electronics/geometry';
import { addBattery } from '../src/models/external/battery';
import { addSpeaker, braidEndpoints, coneSurfaceY, movingSurfaces } from '../src/models/external/speaker';
import type { Finish } from '../src/models/external/parts';
import { route } from '../src/models/electronics/geometry';
import {
  cells,
  batteryAnchors,
  holder,
  seriesContacts,
  seriesRouting,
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

it('routes the free series ends to the correct output anchors without entering cells', () => {
  const free = seriesContacts();
  expect(free.neg.cellIndex).toBe(0);
  expect(free.pos.cellIndex).toBe(3);
  expect(free.neg.point.x).toBeCloseTo(cells[0]?.neg.x ?? 0);
  expect(free.pos.point.x).toBeCloseTo(cells[3]?.pos.x ?? 0);

  const anchors = batteryAnchors();
  const paths = seriesRouting();
  expect(paths.neg[0]?.z).toBeCloseTo(cells[0]?.z ?? 0);
  expect(paths.pos[0]?.z).toBeCloseTo(cells[3]?.z ?? 0);
  expect(paths.neg.at(-1)?.distanceTo(anchors.neg)).toBeLessThan(1e-6);
  expect(paths.pos.at(-1)?.distanceTo(anchors.pos)).toBeLessThan(1e-6);

  const pose = new Matrix4().makeRotationY(Math.PI / 2).setPosition(12, 3, -7);
  expect(seriesRouting(pose).pos.at(-1)?.distanceTo(batteryAnchors(pose).pos)).toBeLessThan(1e-6);
  expect(seriesRouting(pose).neg.at(-1)?.distanceTo(batteryAnchors(pose).neg)).toBeLessThan(1e-6);

  for (const path of [paths.neg, paths.pos]) {
    const curve = route(path, 0.9);
    for (let i = 0; i <= 60; i++) {
      const p = curve.getPoint(i / 60);
      for (const c of cells) {
        const axis = c.pos.clone().sub(c.neg);
        const length = axis.length();
        const unit = axis.clone().divideScalar(length);
        const rel = p.clone().sub(c.neg);
        const t = rel.dot(unit);
        const radial = rel.clone().addScaledVector(unit, -Math.max(0, Math.min(length, t))).length();
        const outside = Math.max(0, -t, t - length);
        expect(Math.hypot(outside, Math.max(0, radial - holder.cellRadius))).toBeGreaterThan(0.54);
      }
    }
  }
});

it('terminates both braided conductors on the actual cone surface', () => {
  const [posEnd, negEnd] = braidEndpoints();
  const anchors = speakerAnchors();
  for (const [end, lug] of [
    [posEnd, anchors.pos],
    [negEnd, anchors.neg],
  ] as const) {
    const r = Math.hypot(end.x, end.z);
    expect(Math.abs(end.y - coneSurfaceY(r))).toBeCloseTo(0.12, 4);
    expect(Math.abs(end.z - lug.z * 0.54)).toBeLessThan(1e-6);
    expect(end.distanceTo(new Vector3(-14.42, 8.72, lug.z))).toBeGreaterThan(7);
  }
  expect(posEnd.z).toBeGreaterThan(0);
  expect(negEnd.z).toBeLessThan(0);
});

it('keeps both braid attachments beneath the paper face at rest', () => {
  const parts = new Parts<Finish>();
  addSpeaker(parts);
  const meshes = parts.build();
  const positions = meshes.find(m => m.finish === 'steel')?.geometry.getAttribute('position');
  if (!positions) throw new Error('Missing braid metal');
  for (const end of braidEndpoints()) {
    let highest = -Infinity;
    for (let i = 0; i < positions.count; i++) {
      const p = new Vector3().fromBufferAttribute(positions, i);
      if (p.distanceTo(end) > 1) continue;
      highest = Math.max(highest, p.y - coneSurfaceY(Math.hypot(p.x, p.z)));
    }
    expect(highest).toBeLessThan(0);
    expect(highest).toBeGreaterThan(-0.2);
  }
  for (const { geometry } of meshes) geometry.dispose();
});

it('contains the insulated series returns within the tray up to the exit fittings', () => {
  for (const path of Object.values(seriesRouting())) {
    for (const p of path.slice(0, -1)) {
      expect(Math.abs(p.x) + 0.55).toBeLessThan(holder.width / 2);
      expect(Math.abs(p.z) + 0.55).toBeLessThan(holder.depth / 2);
      expect(p.y).toBeGreaterThan(0.55);
    }
  }
});
