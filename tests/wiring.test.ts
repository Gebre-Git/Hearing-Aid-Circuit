import { expect, it } from 'vitest';
import { BufferGeometry, Vector3 } from 'three';
import { circuitData } from '../src/data/circuitData';
import { buildCircuitParts } from '../src/models/assembly';
import { anchor } from '../src/models/electronics/placement';
import { batteryAnchors, speakerAnchors } from '../src/models/external/spec';
import { buildWiring, cores } from '../src/models/wiring/routes';
import { wireMeshes } from '../src/models/wiring/geometry';
import { electricalEquivalence } from '../src/utils/physicalPlacement';
import { physicalSocketId, terminalStripId } from '../src/utils/socketOccupancy';
import { clearance } from './wireClearance';
import { componentClearance, surface, separation } from './meshClearance';

const assembly = buildCircuitParts();
const { plan, poses } = assembly;
const wires = buildWiring(assembly);
function wire(id: string) {
  const result = wires.find((w) => w.conductor.id === id);
  if (!result) throw new Error('Missing wire ' + id);
  return result;
}

it('renders just the 19 insulated conductors and accounts for all 43 original IDs once', () => {
  const expected = [
    ...[12, 17, 24, 25, 29, 46, 47, 57, 58, 59, 68, 69].map((i) => 'j_w_' + String(i)),
    ...[56, 66, 67, 71, 72, 81, 82].map((i) => 'c_w_' + String(i)),
  ];
  expect(wires.map((w) => w.conductor.id).sort()).toEqual(expected.sort());
  const remaining = plan.conductors.filter((c) => c.kind === 'internal-strip' || c.kind === 'direct-lead');
  expect([...remaining, ...wires.map((w) => w.conductor)].flatMap((c) => c.sourceWireIds).sort()).toEqual(
    circuitData.w.map((w) => w.id).sort(),
  );
  expect(electricalEquivalence(plan)).toMatchObject({ pinCount: 64, mismatches: [], equivalent: true });
});

it('keeps mounted leads and wire insertions unique, including rail aliases', () => {
  const sockets = plan.components.flatMap((c) =>
    c.endpoints.flatMap((p) => (p.selectedHole ? [physicalSocketId(p.selectedHole)] : [])),
  );
  for (const w of wires) {
    for (const terminal of [w.from, w.to]) {
      if (!terminal.socket) continue;
      sockets.push(physicalSocketId(terminal.socket));
      const p = anchor(terminal.socket);
      const pair = cores(w).find(([, tip]) => tip.x === p.x && tip.z === p.z);
      expect(pair?.[1]).toEqual(p.clone().setY(p.y - 3.2));
      expect(pair?.[0].x).toBe(p.x);
      expect(pair?.[0].z).toBe(p.z);
      expect(pair?.[0].y).toBeGreaterThan(p.y);
    }
  }
  expect(new Set(sockets).size).toBe(sockets.length);
  expect(wire('j_w_46').from.socket).toBe('F15');
  expect([wire('j_w_24'), wire('j_w_25')].map((w) => [w.from.socket, w.to.socket])).toEqual([
    ['I7', 'tp_3'],
    ['I6', 'tn_4'],
  ]);
});

it('lands each cable on its transformed terminal and preserves polarity', () => {
  const battery = batteryAnchors(poses.c_70),
    speaker = speakerAnchors(poses.c_65);
  for (const [id, pin, point, socket] of [
    ['c_w_66', 'pos', speaker.pos, 'C13'],
    ['c_w_67', 'neg', speaker.neg, 'tn_19'],
    ['c_w_71', 'pos', battery.pos, 'tp_1'],
    ['c_w_72', 'neg', battery.neg, 'tn_1'],
  ] as const) {
    const w = wire(id);
    expect(w.conductor.from).toMatchObject({ pinId: pin });
    expect(w.from.point).toEqual(point);
    expect(w.to.socket).toBe(socket);
    expect(w.color).toBe(pin === 'pos' ? '#be2426' : '#24242a');
    expect(w.from.device === 'battery' ? w.path[0] : cores(w).at(-1)?.[1]).toEqual(point);
  }
});

it('starts the sleeve at the elevated lead, with no insertion beneath it', () => {
  const w = wire('c_w_56');
  const pin = plan.components.find((c) => c.id === 'c_54')?.endpoints.find((p) => p.pinId === 'neg');
  expect(w.path[0]).toMatchObject(pin?.spliceAnchor ?? { missing: true });
  expect(w.to.socket).toBe('G11');
  expect(cores(w)).toHaveLength(1);
});

it('crosses over the trough in separate layers on equivalent capacitor strips', () => {
  const upper = wire('c_w_81'),
    lower = wire('c_w_82');
  expect([upper.from.socket, upper.to.socket, lower.from.socket, lower.to.socket]).toEqual([
    'D4',
    'F5',
    'D5',
    'F4',
  ]);
  expect(terminalStripId('D4')).toBe(terminalStripId('E4'));
  expect(terminalStripId('D5')).toBe(terminalStripId('E5'));
  const cross = (a: Vector3, b: Vector3) => a.x * b.z - a.z * b.x;
  const gaps: number[] = [];
  upper.path.forEach((a, i) => {
    lower.path.forEach((b, j) => {
      const c = upper.path[i + 1],
        d = lower.path[j + 1];
      if (!c || !d) return;
      const u = c.clone().sub(a),
        v = d.clone().sub(b),
        delta = b.clone().sub(a);
      const det = cross(u, v);
      if (!det) return;
      const t = cross(delta, v) / det,
        s = cross(delta, u) / det;
      if (t >= 0 && t <= 1 && s >= 0 && s <= 1) gaps.push(a.y + t * u.y - b.y - s * v.y);
    });
  });
  expect(gaps).toHaveLength(1);
  expect(gaps[0]).toBeGreaterThan(upper.radius + lower.radius + 0.5);
});

it('has finite centerlines, positive spans, feasible bends and traceable merged faces', () => {
  for (const w of wires) {
    w.path.forEach((b, i) => {
      const a = w.path[i - 1],
        c = w.path[i + 1];
      expect(b.toArray().every(Number.isFinite)).toBe(true);
      if (a) expect(b.distanceTo(a)).toBeGreaterThan(1e-5);
      if (!a || !c) return;
      const ab = b.clone().sub(a),
        bc = c.clone().sub(b);
      const r = a.distanceTo(c) / (2 * Math.sin(ab.angleTo(bc)));
      expect(r).toBeGreaterThan(w.radius * 1.8);
    });
  }
  const meshes = wireMeshes(wires);
  for (const { geometry, finish } of meshes) {
    expect(geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true);
    expect(geometry.getAttribute('normal').array.every(Number.isFinite)).toBe(true);
    const ranges = geometry.userData.wireRanges as {
      wire: (typeof wires)[number];
      firstFace: number;
      count: number;
    }[];
    let total = 0;
    for (const r of ranges) {
      expect(r.firstFace).toBe(total);
      total += r.count;
    }
    expect(total * 3).toBe(geometry.getAttribute('position').count);
    if (finish === 'pvc') expect(ranges.map((r) => r.wire)).toEqual(wires);
    geometry.dispose();
  }
});

it('clears other wires, mounted meshes, board and floor', () => {
  expect(clearance(assembly, wires)).toEqual({});
});

it('checks the four target gaps and warns on other close component or conductor pairs', () => {
  const report = componentClearance(assembly, wires);
  for (const [pair, entry] of Object.entries(report)) {
    if (entry.severity === 'near') console.warn(pair, entry.gap.toFixed(3), 'mm clearance');
    expect(['near', 'clear'], pair).toContain(entry.severity);
  }
  for (const pair of ['c_30 c_33', 'c_48 c_49', 'c_49 c_54', 'c_20 j_w_25']) {
    expect(report[pair]?.gap, pair).toBeGreaterThanOrEqual(0.2);
  }
});

it('detects the original c_33 lead penetrating the lowered c_30 body', () => {
  const lowered = {
    ...plan,
    components: plan.components.map((p) => (p.id === 'c_30' ? { ...p, elevationMm: 2.4 } : p)),
  };
  const report = componentClearance(buildCircuitParts(lowered, circuitData), []);
  expect(report['c_30 c_33']?.severity).toBe('intersection');
});

it('distinguishes a transverse cut, edge contact and a small positive gap', () => {
  const horizontal = surface(
    new BufferGeometry().setFromPoints([new Vector3(-2, 0, -2), new Vector3(2, 0, -2), new Vector3(0, 0, 2)]),
  );
  function vertical(y: number) {
    return surface(
      new BufferGeometry().setFromPoints([
        new Vector3(-0.5, y, 0),
        new Vector3(0.5, y, 0),
        new Vector3(0, 1, 0),
      ]),
    );
  }
  expect(separation(horizontal, vertical(-1))?.severity).toBe('intersection');
  expect(separation(horizontal, vertical(0))?.severity).toBe('contact');
  expect(separation(horizontal, vertical(0.005))?.severity).toBe('near');
  expect(separation(horizontal, vertical(0.005))?.gap).toBeCloseTo(0.005, 6);
});

it('detects a crossing between long spans even when their endpoints are clear', () => {
  const path = (z: number) => [new Vector3(-10, 52, z), new Vector3(10, 52, -z)];
  const hits = clearance(assembly, [
    { ...wire('j_w_57'), path: path(10) },
    { ...wire('j_w_58'), path: path(-10) },
  ]);
  expect(hits['j_w_58 j_w_57']?.gap).toBeLessThan(-1);
});
