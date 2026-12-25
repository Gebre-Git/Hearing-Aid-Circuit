import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BREADBOARD_SPEC, insertionPosition } from '../src/data/breadboardSpec';
import {
  buildPhysicalPlacement,
  coverageSummary,
  electricalEquivalence,
  externalPoses,
  KY038_HEADER_ORDER,
  KY038_MOUNT,
  ky038Bodies,
} from '../src/utils/physicalPlacement';
import { headerAnchors, pcb as kyPcb } from '../src/models/ky038/spec';
import { physicalSocketId, terminalStripId } from '../src/utils/socketOccupancy';

const plan = buildPhysicalPlacement();
const summary = coverageSummary(plan);
const byId = new Map(plan.components.map((p) => [p.id, p]));

describe('plan coverage and determinism', () => {
  it('covers all 26 component IDs exactly once and all 43 wire IDs', () => {
    expect(summary.componentCount).toBe(26);
    expect(summary.duplicateIds).toEqual([]);
    expect(new Set(plan.components.map((p) => p.type))).toEqual(new Set([
      'breadboard', 'lm386', 'opamp', 'resistor', 'capacitor', 'ceramic', 'snd_ky038', 'speaker', 'aa_holder',
    ]));
    expect(plan.components.filter((p) => p.type === 'resistor')).toHaveLength(10);
    expect(plan.components.filter((p) => p.type === 'capacitor')).toHaveLength(7);
    expect(plan.components.filter((p) => p.type === 'ceramic')).toHaveLength(3);
    expect(summary.missingWires).toEqual([]);
    expect(plan.conductors).toHaveLength(44);
  });

  it('generates identical placements on repeated runs', () => {
    const serialize = (p: typeof plan) => JSON.stringify({ components: p.components, conductors: p.conductors, substitutions: p.substitutions });
    expect(serialize(buildPhysicalPlacement())).toBe(serialize(plan));
  });

  it('keeps circuitsnerd.json byte-identical', () => {
    const hash = createHash('sha256').update(readFileSync('src/data/circuitsnerd.json')).digest('hex');
    expect(hash).toBe('c0258d3153be85307e7cbdd4d2e72c752eff48d62e81b04ab757ab601bd40c67');
  });
});

describe('known physical constraints', () => {
  it('keeps every physical socket uniquely occupied, including rail aliases', () => {
    expect(plan.diagnostics.filter((d) => d.code === 'SOCKET_COLLISION')).toEqual([]);
    expect(plan.occupancy.conflicts.filter((c) => c.severity === 'collision')).toEqual([]);
    expect(plan.occupancy.sockets.get(physicalSocketId('J15'))?.map((o) => o.holeId)).toEqual(['J15']);
  });

  it('resolves c_30 span without occupying F26', () => {
    const p = byId.get('c_30');
    const a = p?.endpoints.find((e) => e.pinId === 'p1')?.selectedHole;
    const b = p?.endpoints.find((e) => e.pinId === 'p2')?.selectedHole;
    expect([a, b]).toEqual(['G26', 'J25']);
    expect(a).not.toBe('F26');
    const pa = a ? insertionPosition(a) : null, pb = b ? insertionPosition(b) : null;
    expect(pa && pb ? Math.hypot(pa.x - pb.x, pa.z - pb.z) : 0).toBeCloseTo(8.032, 2);
    expect(summary.spans.every((s) => s.span >= 7.6)).toBe(true);
  });

  it('separates the two 100 uF cans and clears the LM386', () => {
    const c63 = byId.get('c_63'), c64 = byId.get('c_64');
    expect(c63?.endpoints.map((e) => e.selectedHole).sort()).toEqual(['A12', 'A13']);
    expect(c64?.endpoints.map((e) => e.selectedHole).sort()).toEqual(['D12', 'E13']);
    expect(c64?.elevationMm).toBeGreaterThan(5);
    expect(plan.diagnostics.filter((d) => d.code === 'BODY_COLLISION' || d.code === 'DIP_EXCLUSION')).toEqual([]);
  });

  it('mounts c_20 upright directly on H5-H8 with AO/G/+/DO order and isolated DO', () => {
    const p = byId.get('c_20');
    expect(p?.source).toBe('mounted');
    expect(KY038_HEADER_ORDER.map((h) => [h.pin, h.hole])).toEqual([
      ['ao', 'H5'], ['gnd', 'H6'], ['vcc', 'H7'], ['do', 'H8'],
    ]);
    expect(p?.endpoints.map((e) => [e.pinId, e.selectedHole])).toEqual([
      ['ao', 'H5'], ['gnd', 'H6'], ['vcc', 'H7'], ['do', 'H8'],
    ]);
    const anchors = headerAnchors(externalPoses().c_20);
    KY038_HEADER_ORDER.forEach(({ hole }, i) => {
      expect(anchors[i]?.insertion.distanceTo(insertionPosition(hole))).toBeLessThan(1e-6);
      expect(anchors[i]?.tip.y).toBeCloseTo(BREADBOARD_SPEC.topY - 3.6, 6);
    });
    expect(p?.endpoints.find((e) => e.pinId === 'ao')?.originalHole).toBe('G5');
    expect(p?.endpoints.find((e) => e.pinId === 'gnd')?.originalHole).toBe('tn_4');
    expect(p?.endpoints.find((e) => e.pinId === 'vcc')?.originalHole).toBe('tp_3');
    expect(p?.endpoints.find((e) => e.pinId === 'do')?.wireIds).toEqual([]);
    expect(electricalEquivalence(plan).isolated).toContain('c_20.do');
    expect(plan.conductors.find((c) => c.id === 'c_w_26')).toMatchObject({ kind: 'internal-strip', sourceWireIds: ['w_26'] });
    expect(plan.conductors.find((c) => c.id === 'j_w_24')).toMatchObject({ from: { holeId: KY038_MOUNT.vccJumper }, to: { holeId: 'tp_3' } });
    expect(plan.conductors.find((c) => c.id === 'j_w_25')).toMatchObject({ from: { holeId: KY038_MOUNT.groundJumper }, to: { holeId: 'tn_4' } });
    expect(terminalStripId(KY038_MOUNT.groundJumper)).toBe(terminalStripId(KY038_MOUNT.gnd));
    expect(terminalStripId(KY038_MOUNT.vccJumper)).toBe(terminalStripId(KY038_MOUNT.vcc));
    for (const hole of ['H5', 'H6', 'H7', 'H8', 'I6', 'I7'] as const) {
      expect(plan.occupancy.sockets.get(physicalSocketId(hole))).toHaveLength(1);
    }
    const bodies = ky038Bodies(externalPoses().c_20);
    expect(bodies.map((b) => b.id)).toEqual(['c_20:pcb', 'c_20:header', 'c_20:trimmer', 'c_20:capsule']);
    expect(bodies[0]?.minY).toBeCloseTo(BREADBOARD_SPEC.topY + kyPcb.clearance, 6);
  });

  it('preserves c_27 mounted leads and flags crossing extensions', () => {
    const p = byId.get('c_27');
    expect(p?.endpoints.map((e) => [e.pinId, e.selectedHole])).toEqual([['neg', 'E5'], ['pos', 'E4']]);
    expect(plan.conductors.filter((c) => c.crossingGroup === 'c27-trough-crossing').map((c) => c.sourceWireIds[0]).sort()).toEqual(['w_81', 'w_82']);
  });

  it('uses an insulated extension for c_54.neg instead of a 40 mm radial lead', () => {
    const p = byId.get('c_54');
    expect(p?.endpoints.find((e) => e.pinId === 'pos')?.selectedHole).toBe('D26');
    expect(p?.endpoints.find((e) => e.pinId === 'neg')?.selectedHole).toBeUndefined();
    expect(plan.conductors.some((c) => c.id === 'ext_c_54_neg_lead')).toBe(true);
  });
});

describe('collision and electrical validation', () => {
  it('reports no errors and finite anchors/transforms', () => {
    expect(summary.errors).toEqual([]);
    for (const p of plan.components) {
      for (const e of p.endpoints) {
        for (const value of e.anchor ? Object.values(e.anchor) : []) expect(Number.isFinite(value)).toBe(true);
      }
      if (p.pose) expect(p.pose.elements.every(Number.isFinite)).toBe(true);
    }
  });

  it('preserves exact pin-group electrical equivalence for all 64 physical pins', () => {
    const result = electricalEquivalence(plan);
    expect(result.pinCount).toBe(64);
    expect(result.mismatches).toEqual([]);
    expect(result.equivalent).toBe(true);
    expect(result.isolated.sort()).toEqual(['c_16.pos', 'c_18.p1', 'c_2.byp', 'c_2.g1', 'c_20.do']);
  });

  it('classifies all 43 source wires without a redundant AO jumper', () => {
    const kinds = plan.conductors.reduce<Record<string, number>>((acc, c) => {
      acc[c.kind] = (acc[c.kind] ?? 0) + 1;
      return acc;
    }, {});
    expect(kinds).toEqual({
      jumper: 12,
      'direct-lead': 23,
      'external-cable': 4,
      'mounted-extension': 2,
      extension: 2,
      'internal-strip': 1,
    });
    expect(plan.conductors).toHaveLength(44);
    expect(plan.conductors.filter((c) => c.sourceWireIds.includes('w_26'))).toHaveLength(1);
  });

  it('substitutes only within equivalent terminal strips', () => {
    for (const s of plan.substitutions) {
      expect(terminalStripId(s.from)).toBe(terminalStripId(s.to));
    }
    expect(plan.substitutions.map((s) => s.subject)).toContain('w_46.from');
    expect(plan.substitutions.map((s) => s.subject)).toContain('c_30.p2');
  });

  it('keeps original electrical holes distinct from selected physical holes', () => {
    expect(byId.get('c_30')?.endpoints.find((e) => e.pinId === 'p2')).toMatchObject({ originalHole: 'G25', selectedHole: 'J25' });
    expect(byId.get('c_64')?.endpoints.find((e) => e.pinId === 'neg')).toMatchObject({ originalHole: 'C13', selectedHole: 'E13' });
    expect(byId.get('c_65')?.endpoints.find((e) => e.pinId === 'pos')?.originalHole).toBe('E13');
  });
});
