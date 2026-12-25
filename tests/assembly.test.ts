import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Box3, Vector3 } from 'three';
import { circuitData } from '../src/data/circuitData';
import { buildCircuitParts } from '../src/models/assembly';
import { headerAnchors } from '../src/models/ky038/spec';
import { batteryAnchors, speakerAnchors, preview } from '../src/models/external/spec';
import { insertionPosition } from '../src/data/breadboardSpec';
import { KY038_HEADER_ORDER, KY038_MOUNT } from '../src/utils/physicalPlacement';

const { parts, componentIds, plan, poses } = buildCircuitParts();
const batches = parts.build();
const byId = new Map(plan.components.map((p) => [p.id, p]));

function vertices(finish: string): Vector3[] {
  const batch = batches.find((b) => b.finish === finish);
  if (!batch) return [];
  const pos = batch.geometry.getAttribute('position');
  return Array.from({ length: pos.count }, (_, i) => new Vector3().fromBufferAttribute(pos, i));
}

function hasVertexNear(points: Vector3[], target: Vector3, radius: number): boolean {
  return points.some((p) => p.distanceTo(target) < radius);
}

describe('complete 26-object assembly', () => {
  it('renders every source object exactly once with no development samples', () => {
    expect(componentIds).toHaveLength(26);
    expect(new Set(componentIds).size).toBe(26);
    expect(componentIds).toEqual(circuitData.c.map((c) => c.id));
    const counts = circuitData.c.reduce<Record<string, number>>((acc, c) => {
      acc[c.type] = (acc[c.type] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({
      breadboard: 1, lm386: 1, opamp: 1, resistor: 10,
      capacitor: 7, ceramic: 3, snd_ky038: 1, speaker: 1, aa_holder: 1,
    });
    expect(existsSync('src/models/electronics/preview.ts')).toBe(false);
    for (const file of ['src/models/Electronics.tsx', 'src/models/ExternalDevices.tsx', 'src/scene/CircuitCanvas.tsx']) {
      expect(readFileSync(file, 'utf8')).not.toContain('import.meta.env.DEV');
    }
    expect(readFileSync('src/models/Electronics.tsx', 'utf8')).not.toContain('previewTransform');
  });

  it('generates finite, board-scale merged geometry with confirmed value markings', () => {
    const finishes = batches.map((b) => b.finish);
    expect(finishes).toContain('ink:LM386');
    expect(finishes).toContain('ink:DUAL OP AMP');
    expect(finishes).toContain('ink:103');
    expect(finishes).toContain('wrap:10 µF');
    expect(finishes).toContain('wrap:100 µF');
    expect(finishes.some((f) => f.startsWith('ink:') && f === 'ink:undefined')).toBe(false);
    const bounds = new Box3();
    let triangles = 0;
    for (const { geometry } of batches) {
      for (const attr of Object.values(geometry.attributes)) {
        expect(attr.array.every(Number.isFinite)).toBe(true);
      }
      geometry.computeBoundingBox();
      if (geometry.boundingBox) bounds.union(geometry.boundingBox);
      geometry.computeBoundingSphere();
      expect(geometry.boundingSphere?.radius).toBeGreaterThan(0);
      triangles += geometry.getAttribute('position').count / 3;
    }
    expect(bounds.max.y).toBeGreaterThan(20);
    expect(bounds.min.y).toBeGreaterThanOrEqual(0);
    expect(Math.abs(bounds.min.x)).toBeLessThan(60);
    expect(Math.abs(bounds.max.x)).toBeLessThan(60);
    expect(triangles).toBeGreaterThan(10000);
  });
});

describe('placement-to-render geometry', () => {
  it('places metallic lead vertices at every on-board passive and DIP insertion hole', () => {
    const metal = vertices('metal');
    const anchors: Vector3[] = [];
    for (const placement of plan.components) {
      if (placement.id === 'c_20' || placement.id === 'c_65' || placement.id === 'c_70') continue;
      for (const e of placement.endpoints) {
        if ((e.connection === 'direct' || e.connection === 'mounted-extension') && e.selectedHole) {
          anchors.push(new Vector3(e.anchor?.x ?? 0, 7.8, e.anchor?.z ?? 0));
        }
      }
    }
    expect(anchors.length).toBe(55);
    for (const target of anchors) {
      expect(hasVertexNear(metal, target, 0.5), `lead near ${JSON.stringify(target.toArray())}`).toBe(true);
    }
  });

  it('terminates c_54 negative lead at the elevated splice without entering the board', () => {
    const splice = byId.get('c_54')?.endpoints.find((e) => e.pinId === 'neg')?.spliceAnchor;
    expect(splice).toBeDefined();
    expect(splice?.y).toBeGreaterThan(9.5);
    const metal = vertices('metal');
    const start = new Vector3(splice?.x ?? 0, splice?.y ?? 0, splice?.z ?? 0);
    expect(hasVertexNear(metal, start, 0.5)).toBe(true);
    expect(byId.get('c_54')?.endpoints.find((e) => e.pinId === 'neg')?.selectedHole).toBeUndefined();
  });

  it('mounts KY-038 directly at H5-H8 and grounds battery and speaker on the studio surface', () => {
    const anchors = headerAnchors(poses.c_20);
    KY038_HEADER_ORDER.forEach(({ hole }, i) => {
      expect(anchors[i]?.insertion.distanceTo(insertionPosition(hole))).toBeLessThan(1e-6);
      expect(anchors[i]?.tip.y).toBeCloseTo(5.9, 6);
    });
    expect(KY038_MOUNT.do).toBe('H8');
    expect(poses.c_20.elements[13]).toBeCloseTo(11.9, 6);
    expect(poses.c_70.elements[13]).toBe(0);
    expect(poses.c_65.elements[13]).toBe(0);
    expect(poses.c_70.elements[12]).toBeCloseTo(preview.battery.x);
    expect(poses.c_65.elements[12]).toBeCloseTo(preview.speaker.x);
    expect(batteryAnchors(poses.c_70).pos.x).toBeCloseTo(preview.battery.x + 32, 6);
    expect(batteryAnchors(poses.c_70).neg.x).toBeCloseTo(preview.battery.x + 32, 6);
    expect(speakerAnchors(poses.c_65).pos.x).toBeCloseTo(preview.speaker.x - 17.6, 6);
    expect(speakerAnchors(poses.c_65).neg.x).toBeCloseTo(preview.speaker.x - 17.6, 6);
  });
});
