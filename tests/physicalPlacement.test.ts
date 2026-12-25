import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BREADBOARD_SPEC, insertionPosition } from '../src/data/breadboardSpec';
import {
  buildPhysicalPlacement,
  coverageSummary,
  electricalEquivalence,
  externalPoses,
} from '../src/utils/physicalPlacement';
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

  it('keeps c_20 off-board with a harness and DO unconnected', () => {
    const p = byId.get('c_20');
    expect(p?.endpoints.every((e) => e.selectedHole === undefined)).toBe(true);
    expect(p?.endpoints.find((e) => e.pinId === 'ao')?.originalHole).toBe('G5');
    expect(p?.endpoints.find((e) => e.pinId === 'gnd')?.originalHole).toBe('tn_4');
    expect(p?.endpoints.find((e) => e.pinId === 'vcc')?.originalHole).toBe('tp_3');
    expect(p?.endpoints.find((e) => e.pinId === 'do')).toBeUndefined();
    expect(plan.conductors.filter((c) => c.kind === 'harness')).toHaveLength(3);
    expect(externalPoses().c_20.elements[14]).toBeGreaterThan(BREADBOARD_SPEC.width / 2);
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

  it('preserves exact pin-group electrical equivalence with the derived netlist', () => {
    const result = electricalEquivalence(plan);
    expect(result.pinCount).toBeGreaterThan(50);
    expect(result.mismatches).toEqual([]);
    expect(result.equivalent).toBe(true);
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
