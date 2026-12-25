import { Matrix4 } from 'three';
import { BREADBOARD_SPEC, insertionPosition } from '../data/breadboardSpec';
import { circuitData } from '../data/circuitData';
import { pcb as kyPcb } from '../models/ky038/spec';
import { holder as batterySpec, preview as externalPreview, speakerDiameter } from '../models/external/spec';
import type { BreadboardHoleId, CircuitData, ComponentType, Ky038Pin } from '../types/circuit';
import { buildNetlist, connectBreadboardStrips, holeKey, pinKey } from './circuitConnectivity';
import {
  analyzeOccupancy,
  equivalentHoles,
  isBreadboardHoleId,
  physicalSocketId,
  spanMm,
  terminalStripId,
  type OccupancyReport,
} from './socketOccupancy';

export type PlacementSource =
  | 'board'
  | 'fixed-dip'
  | 'mounted'
  | 'wire-derived'
  | 'equivalent-substitution'
  | 'external-pose';

export type ConnectionMode = 'direct' | 'extension' | 'external-cable' | 'mounted-extension';

export interface PhysicalEndpoint {
  pinId: string;
  originalHole?: BreadboardHoleId | undefined;
  selectedHole?: BreadboardHoleId | undefined;
  anchor: { x: number; y: number; z: number } | null;
  /** Elevated, non-socket lead termination (c_54.neg splice for Stage 5 extension). */
  spliceAnchor?: { x: number; y: number; z: number } | undefined;
  connection: ConnectionMode;
  wireIds: string[];
}

export interface ComponentPlacement {
  id: string;
  type: ComponentType;
  source: PlacementSource;
  justification: string;
  endpoints: PhysicalEndpoint[];
  orientationDeg: number;
  elevationMm: number;
  tiltRad: number;
  leadRouting: string[];
  pose?: Matrix4;
}

export interface WireSubstitution {
  wireId: string;
  from?: BreadboardHoleId;
  to?: BreadboardHoleId;
  reason: string;
}

export interface LeadSubstitution {
  compId: string;
  pinId: string;
  wireId: string;
  to: BreadboardHoleId;
  reason: string;
}

export type ConductorNode = { compId: string; pinId: string } | { holeId: BreadboardHoleId };

export interface PlannedConductor {
  id: string;
  sourceWireIds: string[];
  kind: 'jumper' | 'direct-lead' | 'extension' | 'internal-strip' | 'external-cable' | 'mounted-extension';
  from: ConductorNode;
  to: ConductorNode;
  crossingGroup?: string;
  note?: string;
}

export interface SubstitutionRecord {
  subject: string;
  from: BreadboardHoleId;
  to: BreadboardHoleId;
  reason: string;
}

export interface Diagnostic {
  severity: 'error' | 'warning' | 'info';
  code: string;
  message: string;
}

export interface PhysicalPlacementPlan {
  components: ComponentPlacement[];
  conductors: PlannedConductor[];
  substitutions: SubstitutionRecord[];
  occupancy: OccupancyReport;
  diagnostics: Diagnostic[];
}

const MIN_RESISTOR_SPAN_MM = 7.6;
const MAX_DIRECT_LEAD_MM = 45;
const BODY_MARGIN_MM = 0.3;

/** Direct upright KY-038 header mount; jumper sockets share the H6/H7 strips. */
export const KY038_MOUNT = {
  ao: 'H5',
  gnd: 'H6',
  vcc: 'H7',
  do: 'H8',
  groundJumper: 'I6',
  vccJumper: 'I7',
} as const satisfies Record<Ky038Pin | 'do' | 'groundJumper' | 'vccJumper', BreadboardHoleId>;

/** Board-side substitutions, all within the original terminal strip or rail. */
export const WIRE_SUBSTITUTIONS: readonly WireSubstitution[] = [
  { wireId: 'w_46', from: 'F15', reason: 'Frees J15 shared with c_45.pos; same column 15 lower strip.' },
  { wireId: 'w_66', to: 'C13', reason: 'Frees E13 for c_64.neg while clearing both 100 uF cans; same column 13 upper strip.' },
];

/** Component-lead substitutions on the same internal strip as the original hole. */
export const LEAD_SUBSTITUTIONS: readonly LeadSubstitution[] = [
  { compId: 'c_30', pinId: 'p2', wireId: 'w_32', to: 'J25', reason: 'Original G25 gives 2.54 mm span; G26/J25 is 8.03 mm >= 7.6 mm.' },
  { compId: 'c_49', pinId: 'p2', wireId: 'w_53', to: 'bp_25', reason: 'Moves resistor body clear of c_39 10 uF can; same bp rail.' },
  { compId: 'c_60', pinId: 'pos', wireId: 'w_62', to: 'A9', reason: 'Moves ceramic disc clear of c_64 100 uF can; same column 9 upper strip.' },
  { compId: 'c_60', pinId: 'neg', wireId: 'w_61', to: 'A11', reason: 'Moves ceramic disc clear of c_64 100 uF can; same column 11 upper strip.' },
  { compId: 'c_64', pinId: 'pos', wireId: 'w_77', to: 'D12', reason: 'Staggers 100 uF can clear of c_63; same column 12 upper strip.' },
  { compId: 'c_64', pinId: 'neg', wireId: 'w_78', to: 'E13', reason: 'Staggers 100 uF can clear of c_63; same column 13 upper strip.' },
];

const ELEVATION: Record<string, { elevation: number; tilt: number; orientation: number }> = {
  c_18: { elevation: 5.2, tilt: 0, orientation: 90 },
  c_30: { elevation: 3.45, tilt: 0, orientation: 180 },
  c_49: { elevation: 6.25, tilt: 0, orientation: 180 },
  c_63: { elevation: 3, tilt: 0.13, orientation: 0 },
  c_64: { elevation: 5.2, tilt: -0.13, orientation: 0 },
  c_45: { elevation: 5.4, tilt: 0.08, orientation: 0 },
  c_41: { elevation: 5.4, tilt: 0, orientation: 0 },
  c_60: { elevation: 5.4, tilt: 0, orientation: 180 },
  c_27: { elevation: 3, tilt: 0, orientation: 0 },
  c_16: { elevation: 3, tilt: 0.15, orientation: 0 },
  c_36: { elevation: 3, tilt: 0, orientation: 0 },
  c_39: { elevation: 3, tilt: 0, orientation: 0 },
  c_54: { elevation: 3, tilt: 0, orientation: 0 },
};

const JUSTIFICATION: Record<string, string> = {
  c_1: 'Board centered at origin; Y=0 backing underside, top plane at 9.5 mm.',
  c_2: 'Fixed DIP-8 at mounted holes F9-F12/E12-E9; notch toward column 1.',
  c_3: 'Fixed dual op-amp DIP-8 at mounted holes F25-F28/E28-E25; notch toward column 1.',
  c_18: 'Original H3/bp_2 at 5.2 mm elevation to clear c_13 and c_28 bodies.',
  c_30: 'G26 kept, p2 moved to J25 on the same strip for >=7.6 mm resistor span; elevated 3.45 mm to clear c_33 bare leads.',
  c_49: 'B26 lead formed under c_48 and around c_54. Axis 6.25 mm above the board to clear c_30, p2 at bp_25.',
  c_54: 'Pos lead at D26; neg lead elevated and spliced to insulated extension w_56 to G11.',
  c_63: 'Original A12/A13 with outward tilt +0.13 rad.',
  c_64: 'D12/E13 equivalent holes with elevation 5.2 mm and outward tilt -0.13 rad to clear c_63 and LM386.',
  c_20: 'Upright direct header mount at H5-H8 (AO/G/+/DO); I6->tn_4 and I7->tp_3 jumpers; AO reaches G5 via column 5 lower strip.',
  c_45: 'Mounted J15/J16 retained; w_46 jumper moved to F15 to remove shared socket.',
  c_65: 'External speaker at X=78 mm; positive cable w_66 moved to C13 for c_64 clearance.',
  c_70: 'External four-AA holder at X=-86 mm; output anchors wired to tp_1/tn_1.',
};

/** Rigid poses for the direct-mounted KY-038 and the two off-board devices. */
export function externalPoses() {
  const headerCenter = insertionPosition('H6');
  const nextPin = insertionPosition('H7');
  return {
    c_20: new Matrix4().makeTranslation(
      (headerCenter.x + nextPin.x) / 2,
      BREADBOARD_SPEC.topY + kyPcb.clearance,
      headerCenter.z - kyPcb.pinZ,
    ),
    c_65: new Matrix4().makeTranslation(externalPreview.speaker.x, externalPreview.speaker.y, externalPreview.speaker.z),
    c_70: new Matrix4().makeTranslation(externalPreview.battery.x, externalPreview.battery.y, externalPreview.battery.z),
  } as const;
}

/** Header pin order matches the photographed AO, G, +, DO silkscreen left-to-right. */
export const KY038_HEADER_ORDER = [
  { label: 'AO', pin: 'ao', hole: KY038_MOUNT.ao },
  { label: 'G', pin: 'gnd', hole: KY038_MOUNT.gnd },
  { label: '+', pin: 'vcc', hole: KY038_MOUNT.vcc },
  { label: 'DO', pin: 'do', hole: KY038_MOUNT.do },
] as const;

function substitutedHole(wireId: string, side: 'from' | 'to', original: BreadboardHoleId): BreadboardHoleId {
  const chosen = WIRE_SUBSTITUTIONS.find((s) => s.wireId === wireId)?.[side];
  if (!chosen) return original;
  if (terminalStripId(chosen) !== terminalStripId(original)) {
    throw new Error(`Substitution ${wireId}.${side} changes terminal strip`);
  }
  return chosen;
}

function leadHole(compId: string, pinId: string, original: BreadboardHoleId): BreadboardHoleId {
  const chosen = LEAD_SUBSTITUTIONS.find((s) => s.compId === compId && s.pinId === pinId)?.to;
  if (!chosen) return original;
  if (terminalStripId(chosen) !== terminalStripId(original)) {
    throw new Error(`Lead substitution ${compId}.${pinId} changes terminal strip`);
  }
  return chosen;
}

export function buildPhysicalPlacement(data: CircuitData = circuitData): PhysicalPlacementPlan {
  const substitutions: SubstitutionRecord[] = [];
  for (const s of WIRE_SUBSTITUTIONS) {
    const wire = data.w.find((w) => w.id === s.wireId);
    if (!wire) continue;
    if (s.from && wire.fromComp === 'c_1') substitutions.push({ subject: `${s.wireId}.from`, from: wire.fromPin as BreadboardHoleId, to: s.from, reason: s.reason });
    if (s.to && wire.toComp === 'c_1') substitutions.push({ subject: `${s.wireId}.to`, from: wire.toPin as BreadboardHoleId, to: s.to, reason: s.reason });
  }
  for (const s of LEAD_SUBSTITUTIONS) {
    const wire = data.w.find((w) => w.id === s.wireId);
    const original = wire?.fromComp === 'c_1' ? wire.fromPin : wire?.toComp === 'c_1' ? wire.toPin : undefined;
    if (original && isBreadboardHoleId(original)) substitutions.push({ subject: `${s.compId}.${s.pinId}`, from: original, to: s.to, reason: s.reason });
  }

  const diagnostics: Diagnostic[] = [];
  const poses = externalPoses();
  const pinWires = new Map<string, { wireId: string; hole: BreadboardHoleId }[]>();
  const originalPinWires = new Map<string, BreadboardHoleId>();
  const conductors: PlannedConductor[] = [];

  const addPinWire = (compId: string, pinId: string, wireId: string, hole: BreadboardHoleId, original: BreadboardHoleId) => {
    const key = `${compId}:${pinId}`;
    const list = pinWires.get(key) ?? [];
    list.push({ wireId, hole });
    pinWires.set(key, list);
    if (!originalPinWires.has(key)) originalPinWires.set(key, original);
  };

  const plannedWires = data.w.map((wire) => {
    const sub = (side: 'from' | 'to', compId: string, original: BreadboardHoleId): BreadboardHoleId => {
      const other = side === 'from'
        ? { compId: wire.toComp, pinId: wire.toPin }
        : { compId: wire.fromComp, pinId: wire.fromPin };
      const byLead = LEAD_SUBSTITUTIONS.find((s) => s.compId === other.compId && s.pinId === other.pinId);
      if (byLead) return leadHole(other.compId, other.pinId, original);
      if (compId === 'c_1') return substitutedHole(wire.id, side, original);
      return original;
    };
    return {
      ...wire,
      fromPin: isBreadboardHoleId(wire.fromPin) ? sub('from', wire.fromComp, wire.fromPin) : wire.fromPin,
      toPin: isBreadboardHoleId(wire.toPin) ? sub('to', wire.toComp, wire.toPin) : wire.toPin,
    };
  });

  for (const originalWire of data.w) {
    if (isBreadboardHoleId(originalWire.fromPin) && originalWire.fromComp !== 'c_1') {
      originalPinWires.set(`${originalWire.fromComp}:${originalWire.fromPin}`, originalWire.fromPin);
    }
    if (isBreadboardHoleId(originalWire.toPin) && originalWire.toComp !== 'c_1') {
      originalPinWires.set(`${originalWire.toComp}:${originalWire.toPin}`, originalWire.toPin);
    }
  }

  const kyOriginal = new Map<string, BreadboardHoleId>();
  for (const w of data.w) {
    if (w.fromComp === 'c_20' && isBreadboardHoleId(w.toPin)) kyOriginal.set(w.fromPin, w.toPin);
    if (w.toComp === 'c_20' && isBreadboardHoleId(w.fromPin)) kyOriginal.set(w.toPin, w.fromPin);
  }

  for (const wire of plannedWires) {
    if (wire.fromComp === 'c_20' || wire.toComp === 'c_20') {
      const original = data.w.find((w) => w.id === wire.id);
      const originalBoard = original && isBreadboardHoleId(original.fromComp === 'c_1' ? original.fromPin : original.toPin)
        ? (original.fromComp === 'c_1' ? original.fromPin : original.toPin) : undefined;
      const boardPin = wire.toComp === 'c_1' ? wire.toPin : wire.fromPin;
      if (!isBreadboardHoleId(boardPin)) throw new Error(`Unresolved KY-038 wire ${wire.id}`);
      if (wire.id === 'w_24') {
        conductors.push({ id: 'j_w_24', sourceWireIds: ['w_24'], kind: 'jumper', from: { holeId: KY038_MOUNT.vccJumper }, to: { holeId: boardPin }, note: 'VCC header pin at H7 shares column 7 lower strip with I7.' });
      } else if (wire.id === 'w_25') {
        conductors.push({ id: 'j_w_25', sourceWireIds: ['w_25'], kind: 'jumper', from: { holeId: KY038_MOUNT.groundJumper }, to: { holeId: boardPin }, note: 'GND header pin at H6 shares column 6 lower strip with I6.' });
      } else if (wire.id === 'w_26') {
        conductors.push({ id: 'c_w_26', sourceWireIds: ['w_26'], kind: 'internal-strip', from: { compId: 'c_20', pinId: 'ao' }, to: { holeId: KY038_MOUNT.ao }, note: 'AO pin inserted at H5; G5 lies on the same column 5 lower strip, so no separate insulated wire is needed.' });
      }
      const pin = wire.fromComp === 'c_20' ? wire.fromPin : wire.toPin;
      if (originalBoard && isBreadboardHoleId(originalBoard)) kyOriginal.set(pin, originalBoard);
      continue;
    }
    const originalWire = data.w.find((w) => w.id === wire.id);
    const fromOriginal = isBreadboardHoleId(wire.fromPin) ? wire.fromPin : undefined;
    const toOriginal = isBreadboardHoleId(wire.toPin) ? wire.toPin : undefined;
    const fromBoard = wire.fromComp === 'c_1' && fromOriginal !== undefined;
    const toBoard = wire.toComp === 'c_1' && toOriginal !== undefined;
    const fromHole = fromBoard ? fromOriginal : undefined;
    const toHole = toBoard ? toOriginal : undefined;
    if (fromBoard && toBoard && fromHole && toHole) {
      conductors.push({ id: `j_${wire.id}`, sourceWireIds: [wire.id], kind: 'jumper', from: { holeId: fromHole }, to: { holeId: toHole } });
      continue;
    }
    const component = fromBoard
      ? { compId: wire.toComp, pinId: wire.toPin, boardHole: fromHole }
      : { compId: wire.fromComp, pinId: wire.fromPin, boardHole: toHole };
    if (!component.boardHole) throw new Error(`Unresolved wire ${wire.id}`);
    const origPin = originalWire ? (originalWire.fromComp === 'c_1' ? originalWire.fromPin : originalWire.toPin) : undefined;
    const originalBoardHole = origPin && isBreadboardHoleId(origPin) ? origPin : component.boardHole;
    addPinWire(component.compId, component.pinId, wire.id, component.boardHole, originalBoardHole);
    const compNode: ConductorNode = { compId: component.compId, pinId: component.pinId };
    const holeNode: ConductorNode = { holeId: component.boardHole };
    const from = fromBoard ? holeNode : compNode;
    const to = toBoard ? holeNode : compNode;
    const kind = component.compId === 'c_65' || component.compId === 'c_70' ? 'external-cable'
        : component.compId === 'c_54' && component.pinId === 'neg' ? 'extension'
          : data.c.find((c) => c.id === component.compId)?.mounted?.some((m) => m.pinId === component.pinId) ? 'mounted-extension'
            : 'direct-lead';
    conductors.push({
      id: `c_${wire.id}`,
      sourceWireIds: [wire.id],
      kind,
      from,
      to,
      ...(wire.id === 'w_81' || wire.id === 'w_82' ? { crossingGroup: 'c27-trough-crossing' } : {}),
    });
  }

  // One additional physical conductor: elevated c_54.neg lead to the w_56 splice.
  conductors.push({
    id: 'ext_c_54_neg_lead',
    sourceWireIds: ['w_56'],
    kind: 'extension',
    from: { compId: 'c_54', pinId: 'neg' },
    to: { holeId: 'G11' },
    note: 'Capacitor lead joins insulated extension w_56 above the board; no direct socket insertion.',
  });

  const kyEndpoints: PhysicalEndpoint[] = KY038_HEADER_ORDER.map(({ pin, hole }) => ({
    pinId: pin,
    originalHole: kyOriginal.get(pin),
    selectedHole: hole,
    anchor: insertionPosition(hole),
    connection: 'direct',
    wireIds: data.w
      .filter((w) => (w.fromComp === 'c_20' && w.fromPin === pin) || (w.toComp === 'c_20' && w.toPin === pin))
      .map((w) => w.id),
  }));

  const components: ComponentPlacement[] = [];
  for (const component of data.c) {
    const info = ELEVATION[component.id] ?? { elevation: component.type === 'resistor' ? 2.4 : 3, tilt: 0, orientation: component.rotation ?? 0 };
    const mountedPins = new Map((component.mounted ?? []).map((m) => [m.pinId, m.holeId]));
    const keys = new Set<string>([...mountedPins.keys(), ...[...pinWires.keys()].filter((k) => k.startsWith(`${component.id}:`)).map((k) => k.slice(component.id.length + 1))]);
    const c54Splice = component.id === 'c_54'
      ? (() => {
        const h = pinWires.get('c_54:pos')?.[0]?.hole;
        if (!h) throw new Error('Missing c_54.pos selected hole');
        const p = insertionPosition(h);
        return { x: p.x - 2.45 * 0.85 * 2, y: p.y + 1.3, z: p.z };
      })()
      : undefined;
    const endpoints: PhysicalEndpoint[] = component.id === 'c_20' ? kyEndpoints : [];
    for (const pinId of component.id === 'c_20' ? [] : [...keys].sort()) {
      const originalMount = mountedPins.get(pinId);
      const wires = pinWires.get(`${component.id}:${pinId}`) ?? [];
      const originalHole = originalMount ?? originalPinWires.get(`${component.id}:${pinId}`);
      let selectedHole: BreadboardHoleId | undefined = originalMount;
      let connection: ConnectionMode = originalMount ? 'direct' : 'direct';
      const firstWire = wires[0];
      if (firstWire && component.type !== 'breadboard') {
        const chosen = firstWire.hole;
        if (originalMount) {
          selectedHole = originalMount;
          connection = 'mounted-extension';
        } else if (component.id === 'c_65' || component.id === 'c_70') {
          selectedHole = undefined;
          connection = 'external-cable';
        } else if (component.id === 'c_54' && pinId === 'neg') {
          selectedHole = undefined;
          connection = 'extension';
        } else {
          selectedHole = chosen;
          connection = 'direct';
        }
      }
      const spliceAnchor = component.id === 'c_54' && pinId === 'neg' ? c54Splice : undefined;
      endpoints.push({
        pinId,
        originalHole,
        selectedHole,
        anchor: selectedHole ? insertionPosition(selectedHole) : null,
        ...(spliceAnchor ? { spliceAnchor } : {}),
        connection,
        wireIds: wires.map((w) => w.wireId),
      });
    }
    const isExternal = component.id === 'c_65' || component.id === 'c_70';
    const source: PlacementSource = component.id === 'c_1' ? 'board'
      : component.id === 'c_20' ? 'mounted'
        : isExternal ? 'external-pose'
        : component.type === 'lm386' || component.type === 'opamp' ? 'fixed-dip'
        : component.mounted?.length ? 'mounted'
          : substitutions.some((s) => s.subject.startsWith(`${component.id}.`)) ? 'equivalent-substitution'
            : 'wire-derived';
    components.push({
      id: component.id,
      type: component.type,
      source,
      justification: JUSTIFICATION[component.id] ?? (component.mounted?.length ? 'Original mounted holes.' : 'Direct lead endpoints from source wires.'),
      endpoints,
      orientationDeg: info.orientation,
      elevationMm: info.elevation,
      tiltRad: info.tilt,
      leadRouting: [
        ...(component.id === 'c_27' ? ['w_81 E4->F5 and w_82 E5->F4 cross at the trough; insulated crossing required in Stage 5.'] : []),
        ...(component.id === 'c_54' ? ['w_56 insulated extension from elevated neg lead to G11.'] : []),
        ...(component.id === 'c_20' ? ['H5 AO internal strip to G5 (w_26); I6->tn_4 (w_25) and I7->tp_3 (w_24) jumpers; DO at H8 isolated.'] : []),
      ],
      ...(poses[component.id as keyof typeof poses] ? { pose: poses[component.id as keyof typeof poses] } : {}),
    });
  }

  const occupancy = analyzeOccupancy(
    { ...data, w: plannedWires },
    [...KY038_HEADER_ORDER.map((h) => h.hole), KY038_MOUNT.groundJumper, KY038_MOUNT.vccJumper],
  );
  diagnostics.push(...validatePlacement(components, conductors, occupancy, data, substitutions));
  return { components, conductors, substitutions, occupancy, diagnostics };
}

interface Body {
  kind: 'dip' | 'capsule' | 'tilted-cylinder' | 'disc' | 'box';
  id: string;
  owner: string;
  minY: number;
  maxY: number;
  center: { x: number; z: number };
  halfX?: number;
  halfZ?: number;
  a?: { x: number; z: number };
  b?: { x: number; z: number };
  radius?: number;
  height?: number;
  tilt?: number;
  direction?: { x: number; z: number };
}

function bodyOf(p: ComponentPlacement, data: CircuitData): Body | null {
  const y = BREADBOARD_SPEC.topY + p.elevationMm;
  const endpoints = p.endpoints.map((e) => e.anchor).filter((a): a is { x: number; y: number; z: number } => a !== null);
  const [a, b] = endpoints;
  if (p.type === 'breadboard') return null;
  if (p.type === 'lm386' || p.type === 'opamp') {
    const center = endpoints.reduce((acc, e) => ({ x: acc.x + e.x / endpoints.length, z: acc.z + e.z / endpoints.length }), { x: 0, z: 0 });
    return { kind: 'dip', id: p.id, owner: p.id, center, halfX: 5.2, halfZ: 3.6, minY: BREADBOARD_SPEC.topY, maxY: BREADBOARD_SPEC.topY + 3.84 };
  }
  if (p.type === 'resistor') {
    if (!a || !b) return null;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const ux = ((b.x - a.x) / length) * 3.16, uz = ((b.z - a.z) / length) * 3.16;
    const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
    return {
      kind: 'capsule', id: p.id, owner: p.id, center,
      a: { x: center.x - ux, z: center.z - uz }, b: { x: center.x + ux, z: center.z + uz },
      radius: 1.22, minY: y - 1.22, maxY: y + 1.22,
    };
  }
  if (p.type === 'capacitor') {
    if (!a || !b) return null;
    const source = data.c.find((c) => c.id === p.id);
    const uf = source?.type === 'capacitor' ? source.props.capacitanceUf : 10;
    const radius = uf >= 100 ? 3.15 : 2.45;
    const height = uf >= 100 ? 11.6 : 9;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return {
      kind: 'tilted-cylinder', id: p.id, owner: p.id, a: { x: a.x, z: a.z }, b: { x: b.x, z: b.z },
      radius, height, tilt: p.tiltRad, direction: { x: (b.x - a.x) / length, z: (b.z - a.z) / length },
      center: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, minY: y, maxY: y + height * Math.cos(p.tiltRad),
    };
  }
  if (p.type === 'ceramic') {
    if (!a || !b) return null;
    return { kind: 'disc', id: p.id, owner: p.id, center: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, radius: 2.66, minY: y - 1, maxY: y + 1 };
  }
  if (p.id === 'c_65') return { kind: 'box', id: p.id, owner: p.id, center: { x: externalPreview.speaker.x, z: externalPreview.speaker.z }, halfX: speakerDiameter / 2, halfZ: speakerDiameter / 2, minY: 0, maxY: 16 };
  if (p.id === 'c_70') return { kind: 'box', id: p.id, owner: p.id, center: { x: externalPreview.battery.x, z: externalPreview.battery.z }, halfX: batterySpec.width / 2, halfZ: batterySpec.depth / 2, minY: 0, maxY: batterySpec.height };
  return null;
}

/** Oriented KY-038 parts derived from its direct-mount matrix in local mm. */
export function ky038Bodies(pose: Matrix4): Body[] {
  const e = pose.elements;
  const [tx, ty, tz] = [e[12] ?? 0, e[13] ?? 0, e[14] ?? 0];
  const box = (part: string, x: number, z: number, hx: number, hz: number, minY: number, maxY: number): Body => ({
    kind: 'box', id: `c_20:${part}`, owner: 'c_20', center: { x: tx + x, z: tz + z }, halfX: hx, halfZ: hz, minY: ty + minY, maxY: ty + maxY,
  });
  return [
    box('pcb', 0, -kyPcb.thickness / 2, kyPcb.width / 2, kyPcb.thickness / 2, 0, kyPcb.height),
    box('header', 0, 1.32, 5.08, 1.26, 0.59, 3.11),
    box('trimmer', kyPcb.trimX, kyPcb.trimDepth / 2, 2.46, kyPcb.trimDepth / 2, kyPcb.trimY - 4.97, kyPcb.trimY + 4.97),
    box('capsule', 0, 5.05, kyPcb.micRadius, kyPcb.micRadius, 28.64, 28.64 + kyPcb.micLength),
  ];
}

function bodiesOf(p: ComponentPlacement, data: CircuitData): Body[] {
  if (p.id === 'c_20' && p.pose) return ky038Bodies(p.pose);
  const body = bodyOf(p, data);
  return body ? [body] : [];
}

function segmentPoint(body: Body, u: number): { x: number; z: number } {
  const a = body.a ?? body.center, b = body.b ?? body.center;
  return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u };
}

function cylinderCenterAtHeight(body: Body, h: number): { x: number; z: number } {
  const shift = -Math.sin(body.tilt ?? 0) * h;
  return {
    x: body.center.x + (body.direction?.x ?? 0) * shift,
    z: body.center.z + (body.direction?.z ?? 0) * shift,
  };
}

function pointToBoxDistance(p: { x: number; z: number }, box: Body): number {
  const dx = Math.max(0, Math.abs(p.x - box.center.x) - (box.halfX ?? 0));
  const dz = Math.max(0, Math.abs(p.z - box.center.z) - (box.halfZ ?? 0));
  return Math.hypot(dx, dz);
}

function samples(body: Body): { x: number; z: number }[] {
  if (body.kind === 'tilted-cylinder') return Array.from({ length: 13 }, (_, i) => cylinderCenterAtHeight(body, (body.height ?? 0) * (i / 12)));
  if (body.kind === 'capsule') return Array.from({ length: 13 }, (_, i) => segmentPoint(body, i / 12));
  return [body.center];
}

function horizontalDistance(a: Body, b: Body): number {
  let min = Infinity;
  for (const pa of samples(a)) for (const pb of samples(b)) min = Math.min(min, Math.hypot(pa.x - pb.x, pa.z - pb.z));
  return min;
}

export function validatePlacement(
  components: readonly ComponentPlacement[],
  conductors: readonly PlannedConductor[],
  occupancy: OccupancyReport,
  data: CircuitData = circuitData,
  substitutions: readonly SubstitutionRecord[] = [],
): Diagnostic[] {
  const issues: Diagnostic[] = [];
  const byId = new Map(components.map((p) => [p.id, p]));

  const base = analyzeOccupancy(data);
  for (const sub of substitutions) {
    const candidates = equivalentHoles(sub.from, base);
    if (!candidates.some((c) => c.holeId === sub.to)) {
      issues.push({ severity: 'error', code: 'INVALID_SUBSTITUTION', message: `${sub.subject}: ${sub.to} is not an equivalent socket on the original strip` });
    }
  }
  const socketAliases = new Map<string, Set<string>>();
  const noteHole = (hole: BreadboardHoleId) => {
    const key = physicalSocketId(hole);
    const ids = socketAliases.get(key) ?? new Set<string>();
    ids.add(hole);
    socketAliases.set(key, ids);
  };
  for (const p of components) for (const e of p.endpoints) if (e.selectedHole) noteHole(e.selectedHole);
  for (const c of conductors) for (const n of [c.from, c.to]) if ('holeId' in n) noteHole(n.holeId);
  for (const [key, holes] of socketAliases) {
    if (holes.size > 1) issues.push({ severity: 'error', code: 'RAIL_ALIAS_COLLISION', message: `${key}: ${[...holes].join(', ')}` });
  }

  for (const conflict of occupancy.conflicts) {
    if (conflict.severity === 'collision') {
      issues.push({ severity: 'error', code: 'SOCKET_COLLISION', message: `Duplicate physical socket ${conflict.socketId}` });
    }
  }
  for (const c of data.c) {
    const plan = byId.get(c.id);
    if (!plan) { issues.push({ severity: 'error', code: 'MISSING_COMPONENT', message: `Missing ${c.id}` }); continue; }
    for (const e of plan.endpoints) {
      for (const coord of e.anchor ? [e.anchor.x, e.anchor.y, e.anchor.z] : []) {
        if (!Number.isFinite(coord)) issues.push({ severity: 'error', code: 'INVALID_COORDINATE', message: `${c.id}.${e.pinId}` });
      }
    }
    if (c.type === 'resistor') {
      const a = plan.endpoints.find((e) => e.pinId === 'p1')?.anchor;
      const b = plan.endpoints.find((e) => e.pinId === 'p2')?.anchor;
      if (a && b && Math.hypot(a.x - b.x, a.z - b.z) < MIN_RESISTOR_SPAN_MM) {
        issues.push({ severity: 'error', code: 'SHORT_RESISTOR_SPAN', message: `${c.id} span < ${String(MIN_RESISTOR_SPAN_MM)} mm` });
      }
    }
  }

  const bodies = components.flatMap((p) => bodiesOf(p, data));
  for (const body of bodies) {
    if (body.owner !== 'c_65' && body.owner !== 'c_70' && body.minY < BREADBOARD_SPEC.topY - 0.01) {
      issues.push({ severity: 'error', code: 'BODY_BELOW_BOARD', message: `${body.id} intersects board` });
    }
  }
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      if (!a || !b || a.owner === b.owner) continue;
      if (a.kind === 'box' || b.kind === 'box') {
        const ox = Math.max(0, Math.min(a.center.x + (a.halfX ?? 0), b.center.x + (b.halfX ?? 0)) - Math.max(a.center.x - (a.halfX ?? 0), b.center.x - (b.halfX ?? 0)));
        const oz = Math.max(0, Math.min(a.center.z + (a.halfZ ?? 0), b.center.z + (b.halfZ ?? 0)) - Math.max(a.center.z - (a.halfZ ?? 0), b.center.z - (b.halfZ ?? 0)));
        if (ox > 0 && oz > 0 && a.minY <= b.maxY && b.minY <= a.maxY) {
          issues.push({ severity: 'error', code: 'BODY_COLLISION', message: `${a.id} overlaps ${b.id}` });
        }
        continue;
      }
      const required = (a.radius ?? 0) + (b.radius ?? 0) + BODY_MARGIN_MM;
      if (a.kind === 'capsule' && b.kind === 'capsule') {
        if (horizontalDistance(a, b) < required && a.minY <= b.maxY + BODY_MARGIN_MM && b.minY <= a.maxY + BODY_MARGIN_MM) {
          issues.push({ severity: 'error', code: 'BODY_COLLISION', message: `${a.id} overlaps ${b.id}` });
        }
      } else if (a.kind === 'tilted-cylinder' || b.kind === 'tilted-cylinder') {
        if (horizontalDistance(a, b) < required && a.minY <= b.maxY && b.minY <= a.maxY) {
          issues.push({ severity: 'error', code: 'BODY_COLLISION', message: `${a.id} overlaps ${b.id}` });
        }
      } else if (Math.hypot(a.center.x - b.center.x, a.center.z - b.center.z) < required && a.minY <= b.maxY && b.minY <= a.maxY) {
        issues.push({ severity: 'error', code: 'BODY_COLLISION', message: `${a.id} overlaps ${b.id}` });
      }
    }
  }

  for (const dip of bodies.filter((b) => b.kind === 'dip')) {
    for (const body of bodies) {
      if (body.owner === dip.owner || body.kind === 'box') continue;
      if (body.minY > dip.maxY + BODY_MARGIN_MM || dip.minY > body.maxY + BODY_MARGIN_MM) continue;
      for (const p of samples(body)) {
        if (pointToBoxDistance(p, dip) < (body.radius ?? 0) + BODY_MARGIN_MM) {
          issues.push({ severity: 'error', code: 'DIP_EXCLUSION', message: `${body.id} intrudes on DIP ${dip.id}` });
          break;
        }
      }
    }
  }

  const boardBox: Body = { kind: 'box', id: 'c_1', owner: 'c_1', center: { x: 0, z: 0 }, halfX: BREADBOARD_SPEC.length / 2, halfZ: BREADBOARD_SPEC.width / 2, minY: 0, maxY: BREADBOARD_SPEC.topY };
  for (const body of bodies.filter((b) => b.kind === 'box')) {
    if (body.minY < boardBox.maxY - 0.01 && pointToBoxDistance(body.center, boardBox) === 0) {
      issues.push({ severity: 'error', code: 'EXTERNAL_BOARD_COLLISION', message: `${body.id} overlaps breadboard` });
    }
  }

  // Approximate check: insertion leads must not enter unrelated low bodies above the surface.
  for (const p of components) {
    for (const endpoint of p.endpoints) {
      if (!endpoint.anchor) continue;
      for (const body of bodies) {
        if (body.owner === p.id || body.minY > BREADBOARD_SPEC.topY + 3.5 || endpoint.anchor.y > body.maxY + 0.01) continue;
        if (pointToBoxDistance(endpoint.anchor, body) < (body.radius ?? 0)) {
          issues.push({ severity: 'error', code: 'LEAD_BODY_INTERSECTION', message: `${p.id}.${endpoint.pinId} enters ${body.id}` });
        }
      }
    }
  }

  for (const conductor of conductors) {
    if (conductor.kind !== 'direct-lead') continue;
    if (!('holeId' in conductor.from) || !('holeId' in conductor.to)) continue;
    const a = insertionPosition(conductor.from.holeId), b = insertionPosition(conductor.to.holeId);
    const span = Math.hypot(a.x - b.x, a.z - b.z);
    if (span > MAX_DIRECT_LEAD_MM) {
      issues.push({ severity: 'warning', code: 'LONG_LEAD', message: `${conductor.id} span ${span.toFixed(1)} mm` });
    }
  }
  return issues;
}

/** Reconstructs pin-group equivalence from the physical plan and compares with the original netlist. */
export function electricalEquivalence(plan: PhysicalPlacementPlan, data: CircuitData = circuitData) {
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let root = parent.get(x) ?? x;
    if (!parent.has(x)) parent.set(x, x);
    while (parent.get(root) !== root) {
      const next = parent.get(root);
      if (next === undefined) break;
      parent.set(root, next);
      root = next;
    }
    return root;
  };
  const union = (a: string, b: string) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  connectBreadboardStrips(union);
  for (const p of plan.components) {
    for (const e of p.endpoints) {
      if (e.selectedHole && (e.connection === 'direct' || e.connection === 'mounted-extension')) {
        union(pinKey(p.id, e.pinId), holeKey(e.selectedHole));
      }
    }
  }
  const endNode = (node: ConductorNode) => 'holeId' in node ? holeKey(node.holeId) : pinKey(node.compId, node.pinId);
  for (const conductor of plan.conductors) {
    if (conductor.kind === 'direct-lead') continue;
    union(endNode(conductor.from), endNode(conductor.to));
  }

  const original = new Map<string, string>();
  for (const net of buildNetlist(data)) {
    const canonical = net.pins.map((p) => `${p.compId}.${p.pinId}`).sort().join('|');
    for (const p of net.pins) original.set(`${p.compId}.${p.pinId}`, canonical);
  }
  // 64th physical pin: the KY-038 DO header pin is present on the module but absent from the JSON.
  original.set('c_20.do', 'c_20.do');
  const groups = new Map<string, string[]>();
  for (const key of parent.keys()) {
    if (!key.startsWith('pin:')) continue;
    const root = find(key);
    const list = groups.get(root) ?? [];
    const [, compId, ...rest] = key.split(':');
    list.push(compId !== undefined ? `${compId}.${rest.join(':')}` : key);
    groups.set(root, list);
  }
  const physical = new Map<string, string>();
  for (const pins of groups.values()) {
    const canonical = [...pins].sort().join('|');
    for (const pin of pins) physical.set(pin, canonical);
  }
  const mismatches: { pin: string; expected: string; actual: string }[] = [];
  for (const [pin, expected] of original) {
    const actual = physical.get(pin) ?? '';
    if (actual !== expected) mismatches.push({ pin, expected, actual });
  }
  for (const pin of physical.keys()) {
    if (!original.has(pin)) mismatches.push({ pin, expected: '', actual: physical.get(pin) ?? '' });
  }
  return {
    equivalent: mismatches.length === 0,
    mismatches,
    pinCount: original.size,
    isolated: [...original.entries()].filter(([pin, group]) => group === pin).map(([pin]) => pin),
  };
}

export function coverageSummary(plan: PhysicalPlacementPlan, data: CircuitData = circuitData) {
  const ids = plan.components.map((c) => c.id);
  const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  const wireIds = plan.conductors.flatMap((c) => c.sourceWireIds);
  const missingWires = data.w.map((w) => w.id).filter((id) => !wireIds.includes(id));
  const spans = plan.components
    .filter((c) => c.type === 'resistor')
    .map((c) => {
      const a = c.endpoints.find((e) => e.pinId === 'p1')?.selectedHole ?? 'A1';
      const b = c.endpoints.find((e) => e.pinId === 'p2')?.selectedHole ?? 'A1';
      return { id: c.id, span: spanMm(a, b) };
    });
  return {
    componentCount: ids.length,
    duplicateIds,
    conductorCount: plan.conductors.length,
    missingWires,
    spans,
    errors: plan.diagnostics.filter((d) => d.severity === 'error'),
    warnings: plan.diagnostics.filter((d) => d.severity === 'warning'),
  };
}
