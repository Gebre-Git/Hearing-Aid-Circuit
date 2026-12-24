import { it, expect } from 'vitest';
import { Vector3 } from 'three';
import { circuitData } from '../src/data/circuitData';
import { insertionPosition } from '../src/data/breadboardSpec';
import { dipPins } from '../src/models/electronics/placement';
import { Parts, route, frame } from '../src/models/electronics/geometry';
import { addDip } from '../src/models/electronics/dip';
import { addSamples } from '../src/models/electronics/preview';
import { resistorBands, ceramicCode, sleeveText } from '../src/utils/componentValues';

const chips = circuitData.c.filter((c) => c.type === 'lm386' || c.type === 'opamp');

it('places pins 1–4 on F and 5–8 in reverse on E, notch at minimum X', () => {
  expect(chips).toHaveLength(2);
  for (const chip of chips) {
    const pins = dipPins(chip);
    expect(pins.map((p) => p.hole)).toEqual(
      chip.type === 'lm386'
        ? ['F9', 'F10', 'F11', 'F12', 'E12', 'E11', 'E10', 'E9']
        : ['F25', 'F26', 'F27', 'F28', 'E28', 'E27', 'E26', 'E25'],
    );
    pins.forEach(({ position, hole }, i) => {
      expect(position).toMatchObject(insertionPosition(hole));
      const prev = pins[i - 1];
      if (prev) expect(position.distanceTo(prev.position)).toBeCloseTo(i === 4 ? 7.62 : 2.54);
    });
  }
});

it('encodes all circuit resistor values without a tolerance claim', () => {
  expect(resistorBands(1000)).toEqual(['brown', 'black', 'red']);
  expect(resistorBands(10000)).toEqual(['brown', 'black', 'orange']);
  expect(resistorBands(47000)).toEqual(['yellow', 'violet', 'orange']);
  expect(resistorBands(100000)).toEqual(['brown', 'black', 'yellow']);
  expect(() => resistorBands(1234)).toThrow();
});

it('prints only confirmed capacitances', () => {
  expect(ceramicCode(10)).toBe('103');
  expect(ceramicCode()).toBeUndefined();
  expect(sleeveText(10)).toBe('10 µF');
  expect(sleeveText(100)).toBe('100 µF');
  expect(() => sleeveText(0)).toThrow();
});

it('preserves lead endpoints through bends and rejects collapsed mounts', () => {
  const a = new Vector3(3, 0, 1),
    b = new Vector3(7, 6, 4);
  const path = route([a, new Vector3(3, 6, 1), b]);
  expect(path.getPoint(0)).toEqual(a);
  expect(path.getPoint(1).distanceTo(b)).toBeLessThan(1e-6);
  expect(() => frame(a, a, 1)).toThrow();
});

it('generates finite, board-scale geometry for the complete inspection arrangement', () => {
  const parts = new Parts();
  for (const chip of chips) addDip(parts, chip);
  addSamples(parts);
  for (const { geometry } of parts.build()) {
    for (const attribute of Object.values(geometry.attributes)) {
      expect(attribute.array.every(Number.isFinite)).toBe(true);
    }
    geometry.computeBoundingSphere();
    expect(geometry.boundingSphere?.radius).toBeGreaterThan(0);
    expect(geometry.boundingSphere?.radius).toBeLessThan(50);
  }
});
