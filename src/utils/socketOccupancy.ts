import { BREADBOARD_SPEC, insertionPosition } from '../data/breadboardSpec';
import type { BreadboardHoleId, CircuitData } from '../types/circuit';

/** Canonical physical socket key from its nominal x,z center in millimeters. */
export type PhysicalSocketId = string;
/** Internal electrical strip: `${column}:upper`, `${column}:lower`, or `${rail}:rail`. */
export type TerminalStripId = string;

const HOLE_PATTERN = /^(?:[A-J]|[tb][pn]_)(?:[1-9]|[12]\d|30)$/;

export function isBreadboardHoleId(value: string): value is BreadboardHoleId {
  return HOLE_PATTERN.test(value);
}

export function physicalSocketId(holeId: BreadboardHoleId): PhysicalSocketId {
  const { x, z } = insertionPosition(holeId);
  return `${x.toFixed(2)},${z.toFixed(2)}`;
}

export function terminalStripId(holeId: BreadboardHoleId): TerminalStripId {
  if (holeId.includes('_')) return `${holeId.slice(0, holeId.indexOf('_'))}:rail`;
  const row = holeId.charAt(0);
  return `${holeId.slice(1)}:${BREADBOARD_SPEC.mainRows.indexOf(row as (typeof BREADBOARD_SPEC.mainRows)[number]) < 5 ? 'upper' : 'lower'}`;
}

export interface Occupant {
  kind: 'mounted' | 'wire' | 'reserved';
  holeId: BreadboardHoleId;
  componentId?: string;
  pinId?: string;
  wireId?: string;
}

export interface LocatedOccupant extends Occupant {
  socketId: PhysicalSocketId;
  stripId: TerminalStripId;
}

export interface SocketConflict {
  socketId: PhysicalSocketId;
  /** 'shared' = mounted lead plus jumper/wire (normal); 'collision' = competing occupants. */
  severity: 'shared' | 'collision';
  occupants: LocatedOccupant[];
}

export interface OccupancyReport {
  sockets: Map<PhysicalSocketId, LocatedOccupant[]>;
  conflicts: SocketConflict[];
  mounted: LocatedOccupant[];
  wires: LocatedOccupant[];
  reserved: LocatedOccupant[];
}

function locate(occupant: Occupant): LocatedOccupant {
  return { ...occupant, socketId: physicalSocketId(occupant.holeId), stripId: terminalStripId(occupant.holeId) };
}

/** Pure occupancy analysis; never mutates circuit data or connectivity. */
export function analyzeOccupancy(data: CircuitData, reservedHoles: readonly BreadboardHoleId[] = []): OccupancyReport {
  const mounted: LocatedOccupant[] = [];
  const wires: LocatedOccupant[] = [];
  const reserved: LocatedOccupant[] = [];

  for (const component of data.c) {
    for (const mount of component.mounted ?? []) {
      if (!isBreadboardHoleId(mount.holeId)) continue;
      mounted.push(locate({ kind: 'mounted', holeId: mount.holeId, componentId: component.id, pinId: mount.pinId }));
    }
  }
  for (const wire of data.w) {
    for (const [componentId, pin] of [
      [wire.fromComp, wire.fromPin],
      [wire.toComp, wire.toPin],
    ] as const) {
      if (componentId !== 'c_1' || !isBreadboardHoleId(pin)) continue;
      wires.push(locate({ kind: 'wire', holeId: pin, wireId: wire.id }));
    }
  }
  for (const holeId of reservedHoles) reserved.push(locate({ kind: 'reserved', holeId }));

  const sockets = new Map<PhysicalSocketId, LocatedOccupant[]>();
  for (const occupant of [...mounted, ...wires, ...reserved]) {
    const list = sockets.get(occupant.socketId) ?? [];
    list.push(occupant);
    sockets.set(occupant.socketId, list);
  }

  const conflicts: SocketConflict[] = [];
  for (const [socketId, occupants] of sockets) {
    if (occupants.length < 2) continue;
    const mounts = occupants.filter((o) => o.kind === 'mounted').length;
    const connections = occupants.filter((o) => o.kind === 'wire' || o.kind === 'reserved').length;
    const collision = mounts > 1 || connections > 1;
    conflicts.push({ socketId, severity: collision ? 'collision' : 'shared', occupants });
  }
  return { sockets, conflicts, mounted, wires, reserved };
}

function stripHoles(stripId: TerminalStripId): BreadboardHoleId[] {
  const [head, kind] = stripId.split(':');
  if (!head || !kind) return [];
  if (kind === 'rail') {
    return Array.from({ length: BREADBOARD_SPEC.columns }, (_, i) => `${head}_${String(i + 1)}`)
      .filter(isBreadboardHoleId);
  }
  const rows = kind === 'upper' ? BREADBOARD_SPEC.mainRows.slice(0, 5) : BREADBOARD_SPEC.mainRows.slice(5);
  return rows.map((row) => `${row}${head}`).filter(isBreadboardHoleId);
}

export interface EquivalentCandidate {
  holeId: BreadboardHoleId;
  socketId: PhysicalSocketId;
  stripId: TerminalStripId;
  distanceMm: number;
  status: 'free' | 'occupied' | 'reserved';
  occupants: LocatedOccupant[];
}

/** Alternative logical holes on the same internal strip, ordered by physical distance. */
export function equivalentHoles(holeId: BreadboardHoleId, report: OccupancyReport): EquivalentCandidate[] {
  const origin = insertionPosition(holeId);
  const stripId = terminalStripId(holeId);
  return stripHoles(stripId)
    .map((candidate) => {
      const pos = insertionPosition(candidate);
      const socketId = physicalSocketId(candidate);
      const occupants = report.sockets.get(socketId) ?? [];
      const status: EquivalentCandidate['status'] = occupants.some((o) => o.kind === 'mounted' || o.kind === 'wire')
        ? 'occupied'
        : occupants.length > 0 ? 'reserved' : 'free';
      return {
        holeId: candidate,
        socketId,
        stripId,
        distanceMm: Math.hypot(pos.x - origin.x, pos.z - origin.z),
        status,
        occupants,
      };
    })
    .sort((a, b) => a.distanceMm - b.distanceMm || a.holeId.localeCompare(b.holeId));
}

export function spanMm(a: BreadboardHoleId, b: BreadboardHoleId): number {
  const pa = insertionPosition(a),
    pb = insertionPosition(b);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z);
}

export interface PlacementDiagnostics {
  from: BreadboardHoleId;
  to: BreadboardHoleId;
  spanMm: number;
  status: 'ok' | 'occupied' | 'reserved' | 'collision' | 'same-socket';
  occupants: LocatedOccupant[];
  equivalentFrom: EquivalentCandidate[];
  equivalentTo: EquivalentCandidate[];
}

/** Reports whether two logical holes are physically free and lists equivalent alternatives. */
export function placementDiagnostics(
  from: BreadboardHoleId,
  to: BreadboardHoleId,
  report: OccupancyReport,
): PlacementDiagnostics {
  const socketA = physicalSocketId(from),
    socketB = physicalSocketId(to);
  const occupants = [...(report.sockets.get(socketA) ?? []), ...(report.sockets.get(socketB) ?? [])];
  const conflicts = report.conflicts.filter((c) => c.socketId === socketA || c.socketId === socketB);
  const status = socketA === socketB ? 'same-socket'
    : conflicts.some((c) => c.severity === 'collision') ? 'collision'
      : occupants.some((o) => o.kind === 'mounted' || o.kind === 'wire') ? 'occupied'
        : occupants.length > 0 ? 'reserved' : 'ok';
  return {
    from,
    to,
    spanMm: spanMm(from, to),
    status,
    occupants,
    equivalentFrom: equivalentHoles(from, report),
    equivalentTo: equivalentHoles(to, report),
  };
}
