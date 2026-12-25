import { BREADBOARD_SPEC } from '../data/breadboardSpec';
import type { CircuitData } from '../types/circuit';

export interface ConnectedPin {
  compId: string;
  pinId: string;
}

export interface CircuitNet {
  id: string;
  pins: ConnectedPin[];
  holes: string[];
}

const MAIN_UPPER = ['A', 'B', 'C', 'D', 'E'] as const;
const MAIN_LOWER = ['F', 'G', 'H', 'I', 'J'] as const;
const RAILS = ['tp', 'tn', 'bp', 'bn'] as const;

class UnionFind {
  private readonly parent = new Map<string, string>();

  find(key: string): string {
    let root = this.parent.get(key) ?? key;
    if (!this.parent.has(key)) this.parent.set(key, key);
    while (this.parent.get(root) !== root) {
      const next = this.parent.get(root);
      if (next === undefined) break;
      this.parent.set(root, next);
      root = next;
    }
    return root;
  }

  union(a: string, b: string): void {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }

  keys(): IterableIterator<string> {
    return this.parent.keys();
  }
}

export const holeKey = (hole: string): string => `hole:${hole}`;
export const pinKey = (compId: string, pinId: string): string => `pin:${compId}:${pinId}`;

const adjacentPairs = (rows: readonly string[]): [string, string][] =>
  rows.slice(1).map((row, index) => [rows[index] ?? '', row]);

/** Assumes standard continuous 30-column breadboard strips and rails. */
export function connectBreadboardStrips(union: (a: string, b: string) => void): void {
  for (let col = 1; col <= BREADBOARD_SPEC.columns; col += 1) {
    const c = String(col);
    for (const [a, b] of adjacentPairs(MAIN_UPPER)) union(holeKey(`${a}${c}`), holeKey(`${b}${c}`));
    for (const [a, b] of adjacentPairs(MAIN_LOWER)) union(holeKey(`${a}${c}`), holeKey(`${b}${c}`));
  }
  for (const rail of RAILS) {
    for (let col = 2; col <= BREADBOARD_SPEC.columns; col += 1) {
      union(holeKey(`${rail}_${String(col - 1)}`), holeKey(`${rail}_${String(col)}`));
    }
  }
}

export function buildNetlist(data: CircuitData): CircuitNet[] {
  const uf = new UnionFind();
  connectBreadboardStrips((a, b) => { uf.union(a, b); });

  const endpoint = (compId: string, pinId: string): string =>
    compId === 'c_1' ? holeKey(pinId) : pinKey(compId, pinId);

  for (const component of data.c) {
    for (const mount of component.mounted ?? []) {
      uf.union(holeKey(mount.holeId), pinKey(component.id, mount.pinId));
    }
  }
  for (const wire of data.w) {
    uf.union(endpoint(wire.fromComp, wire.fromPin), endpoint(wire.toComp, wire.toPin));
  }

  const nets = new Map<string, CircuitNet>();
  for (const key of uf.keys()) {
    const root = uf.find(key);
    let net = nets.get(root);
    if (!net) {
      net = { id: root, pins: [], holes: [] };
      nets.set(root, net);
    }
    if (key.startsWith('hole:')) net.holes.push(key.slice(5));
    else {
      const [, compId, ...rest] = key.split(':');
      if (compId !== undefined) net.pins.push({ compId, pinId: rest.join(':') });
    }
  }

  for (const net of nets.values()) {
    net.holes.sort();
    net.pins.sort((a, b) => a.compId.localeCompare(b.compId) || a.pinId.localeCompare(b.pinId));
  }
  return [...nets.values()].sort((a, b) => (a.holes[0] ?? '').localeCompare(b.holes[0] ?? ''));
}

export function getNetForPin(nets: readonly CircuitNet[], compId: string, pinId: string): CircuitNet | undefined {
  return nets.find((net) => net.pins.some((pin) => pin.compId === compId && pin.pinId === pinId));
}

export function getNetForHole(nets: readonly CircuitNet[], holeId: string): CircuitNet | undefined {
  return nets.find((net) => net.holes.includes(holeId));
}

/** Pins whose net contains no other component pin (dangling leads). */
export function getIsolatedPins(nets: readonly CircuitNet[]): ConnectedPin[] {
  return nets
    .filter((net) => net.pins.length === 1)
    .flatMap((net) => net.pins)
    .sort((a, b) => a.compId.localeCompare(b.compId) || a.pinId.localeCompare(b.pinId));
}
