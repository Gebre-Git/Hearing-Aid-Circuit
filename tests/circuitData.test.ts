import { describe, expect, it } from 'vitest';
import { circuitData } from '../src/data/circuitData';
import { BREADBOARD_SPEC, holeToMillimeters } from '../src/data/breadboardSpec';
import { COMPONENT_PINS, COMPONENT_TYPES, type CircuitData } from '../src/types/circuit';
import { validateCircuit } from '../src/utils/circuitValidation';

describe('circuitsnerd.json structure', () => {
  const issues = validateCircuit(circuitData);
  const errors = issues.filter((i) => i.severity === 'error');
  const warnings = issues.filter((i) => i.severity === 'warning');

  it('has no structural errors', () => {
    expect(errors).toEqual([]);
  });

  it('reports only the two ceramic capacitors with missing capacitance', () => {
    expect(warnings.map((w) => w.message)).toEqual([
      'c_41: ceramic capacitance unspecified',
      'c_60: ceramic capacitance unspecified',
    ]);
  });

  it('has expected component and wire counts', () => {
    expect(circuitData.v).toBe('1');
    expect(circuitData.n).toBe(83);
    expect(circuitData.c).toHaveLength(26);
    expect(circuitData.w).toHaveLength(43);

    const counts: Record<string, number> = {};
    for (const c of circuitData.c) counts[c.type] = (counts[c.type] ?? 0) + 1;
    expect(counts).toEqual({
      breadboard: 1,
      lm386: 1,
      opamp: 1,
      resistor: 10,
      capacitor: 7,
      ceramic: 3,
      snd_ky038: 1,
      speaker: 1,
      aa_holder: 1,
    });
  });

  it('uses only known component types and pin names', () => {
    const byType = new Map<string, Set<string>>();
    for (const c of circuitData.c) {
      expect(COMPONENT_TYPES).toContain(c.type);
      byType.set(c.type, new Set());
    }
    for (const c of circuitData.c) {
      if (c.type === 'breadboard') continue;
      for (const m of c.mounted ?? []) byType.get(c.type)?.add(m.pinId);
    }
    for (const w of circuitData.w) {
      const c = circuitData.c.find((item) => item.id === w.fromComp);
      if (c && c.type !== 'breadboard') byType.get(c.type)?.add(w.fromPin);
      const t = circuitData.c.find((item) => item.id === w.toComp);
      if (t && t.type !== 'breadboard') byType.get(t.type)?.add(w.toPin);
    }
    for (const [type, pins] of byType) {
      expect([...pins].sort()).toEqual([...COMPONENT_PINS[type as keyof typeof COMPONENT_PINS]].sort());
    }
  });

  it('keeps every referenced breadboard hole within the 30-column grid', () => {
    const holes = new Set<string>();
    for (const c of circuitData.c) for (const m of c.mounted ?? []) holes.add(m.holeId);
    for (const w of circuitData.w) {
      if (w.fromComp === 'c_1') holes.add(w.fromPin);
      if (w.toComp === 'c_1') holes.add(w.toPin);
    }
    expect(holes.size).toBe(84);
    for (const hole of holes) {
      expect(hole).toMatch(/^([A-J]|[tb][pn])_?([1-9]|[12]\d|30)$/);
      const column = Number(/\d+$/.exec(hole)?.[0]);
      expect(column).toBeGreaterThanOrEqual(1);
      expect(column).toBeLessThanOrEqual(BREADBOARD_SPEC.columns);
    }
  });

  it('assigns unique IDs to components and wires', () => {
    expect(new Set(circuitData.c.map((c) => c.id)).size).toBe(circuitData.c.length);
    expect(new Set(circuitData.w.map((w) => w.id)).size).toBe(circuitData.w.length);
  });
});

describe('validateCircuit', () => {
  it('detects invalid references and properties', () => {
    const broken = structuredClone<CircuitData>(circuitData);
    broken.c.push({ id: 'c_999', type: 'resistor', x: 0, y: 0, props: { resistance: -1 } });
    const wire = broken.w.find((w) => w.id === 'w_24');
    if (!wire) throw new Error('w_24 not found');
    wire.toComp = 'missing';
    const codes = validateCircuit(broken).filter((i) => i.severity === 'error').map((i) => i.code);
    expect(codes).toContain('INVALID_RESISTANCE');
    expect(codes).toContain('UNKNOWN_WIRE_COMPONENT');
  });
});

describe('breadboard millimeter mapping', () => {
  it('uses 2.54 mm pitch and centers the grid', () => {
    const a1 = holeToMillimeters('A1');
    const a2 = holeToMillimeters('A2');
    const a30 = holeToMillimeters('A30');
    expect(a2.x - a1.x).toBeCloseTo(2.54);
    expect(a1.x).toBeCloseTo(-(29 * 2.54) / 2);
    expect(a30.x).toBeCloseTo((29 * 2.54) / 2);
    expect(holeToMillimeters('E5').z - holeToMillimeters('A5').z).toBeCloseTo(4 * 2.54);
    expect(holeToMillimeters('F5').z - holeToMillimeters('E5').z).toBeCloseTo(3 * 2.54);
    expect(holeToMillimeters('tp_1').z).toBeLessThan(holeToMillimeters('tn_1').z);
    expect(holeToMillimeters('bn_1').z).toBeGreaterThan(holeToMillimeters('bp_1').z);
  });
});
