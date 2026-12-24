import { BREADBOARD_SPEC } from '../data/breadboardSpec';
import {
  COMPONENT_PINS,
  COMPONENT_TYPES,
  type CircuitComponent,
  type CircuitData,
  type Wire,
} from '../types/circuit';

export interface ValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
}

const HOLE_PATTERN = /^([A-J]|tp|tn|bp|bn)_?(\d+)$/;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isValidHole(holeId: string): boolean {
  const match = HOLE_PATTERN.exec(holeId);
  if (!match) return false;
  const column = Number(match[2]);
  return Number.isInteger(column) && column >= 1 && column <= BREADBOARD_SPEC.columns;
}

function checkProps(component: CircuitComponent, issues: ValidationIssue[]): void {
  const props = component.props as Record<string, unknown>;
  const keys = Object.keys(props);

  switch (component.type) {
    case 'resistor':
      if (!isFiniteNumber(props.resistance) || props.resistance <= 0) {
        issues.push({ severity: 'error', code: 'INVALID_RESISTANCE', message: `${component.id}: invalid resistance` });
      }
      if (keys.some((k) => k !== 'resistance')) {
        issues.push({ severity: 'error', code: 'UNEXPECTED_PROP', message: `${component.id}: unexpected resistor props` });
      }
      break;
    case 'capacitor':
      if (!isFiniteNumber(props.capacitanceUf) || props.capacitanceUf <= 0) {
        issues.push({ severity: 'error', code: 'INVALID_CAPACITANCE', message: `${component.id}: invalid capacitanceUf` });
      }
      if (keys.some((k) => k !== 'capacitanceUf')) {
        issues.push({ severity: 'error', code: 'UNEXPECTED_PROP', message: `${component.id}: unexpected capacitor props` });
      }
      break;
    case 'ceramic':
      if (props.nf !== undefined && (!isFiniteNumber(props.nf) || props.nf <= 0)) {
        issues.push({ severity: 'error', code: 'INVALID_CAPACITANCE', message: `${component.id}: invalid nf` });
      }
      if (props.nf === undefined) {
        issues.push({ severity: 'warning', code: 'MISSING_CAPACITANCE', message: `${component.id}: ceramic capacitance unspecified` });
      }
      if (keys.some((k) => k !== 'nf')) {
        issues.push({ severity: 'error', code: 'UNEXPECTED_PROP', message: `${component.id}: unexpected ceramic props` });
      }
      break;
    case 'snd_ky038':
      if (!isFiniteNumber(props.lvl) || !isFiniteNumber(props.th)) {
        issues.push({ severity: 'error', code: 'INVALID_MODULE_PROPS', message: `${component.id}: invalid lvl/th` });
      }
      if (keys.some((k) => k !== 'lvl' && k !== 'th')) {
        issues.push({ severity: 'error', code: 'UNEXPECTED_PROP', message: `${component.id}: unexpected KY-038 props` });
      }
      break;
    default:
      if (keys.length > 0) {
        issues.push({ severity: 'error', code: 'UNEXPECTED_PROP', message: `${component.id}: unexpected props on ${component.type}` });
      }
  }
}

function checkComponents(data: CircuitData, issues: ValidationIssue[]): Map<string, CircuitComponent> {
  const byId = new Map<string, CircuitComponent>();
  const boards = new Set<string>();
  const usedHoles = new Map<string, string>();

  for (const component of data.c) {
    if (byId.has(component.id)) {
      issues.push({ severity: 'error', code: 'DUPLICATE_COMPONENT_ID', message: `Duplicate component id ${component.id}` });
    }
    byId.set(component.id, component);
    if (!COMPONENT_TYPES.includes(component.type)) {
      issues.push({ severity: 'error', code: 'UNKNOWN_COMPONENT_TYPE', message: `${component.id}: unknown type ${component.type}` });
    }
    if (!isFiniteNumber(component.x) || !isFiniteNumber(component.y)) {
      issues.push({ severity: 'error', code: 'INVALID_COORDINATE', message: `${component.id}: non-finite x/y` });
    }
    if (component.rotation !== undefined && ![90, 180, 270].includes(component.rotation)) {
      issues.push({ severity: 'error', code: 'INVALID_ROTATION', message: `${component.id}: unsupported rotation ${String(component.rotation)}` });
    }
    if (component.type === 'breadboard') boards.add(component.id);
    checkProps(component, issues);

    const pins = COMPONENT_PINS[component.type];
    const seenPins = new Set<string>();
    for (const mount of component.mounted ?? []) {
      if (!boards.has(mount.boardId)) {
        issues.push({ severity: 'error', code: 'UNKNOWN_BOARD', message: `${component.id}: unknown boardId ${mount.boardId}` });
      }
      if (!isValidHole(mount.holeId)) {
        issues.push({ severity: 'error', code: 'INVALID_HOLE', message: `${component.id}: invalid holeId ${mount.holeId}` });
      }
      if (!pins.includes(mount.pinId)) {
        issues.push({ severity: 'error', code: 'INVALID_MOUNTED_PIN', message: `${component.id}: invalid pinId ${mount.pinId} for ${component.type}` });
      }
      if (seenPins.has(mount.pinId)) {
        issues.push({ severity: 'error', code: 'DUPLICATE_MOUNTED_PIN', message: `${component.id}: pin ${mount.pinId} mounted twice` });
      }
      seenPins.add(mount.pinId);

      const holeKey = `${mount.boardId}:${mount.holeId}`;
      const occupant = usedHoles.get(holeKey);
      if (occupant && occupant !== component.id) {
        issues.push({ severity: 'warning', code: 'SHARED_HOLE', message: `${occupant} and ${component.id} share ${holeKey}` });
      }
      usedHoles.set(holeKey, component.id);
    }
  }

  return byId;
}

function checkWires(data: CircuitData, byId: Map<string, CircuitComponent>, issues: ValidationIssue[]): void {
  const seen = new Set<string>();

  const checkEndpoint = (wire: Wire, side: 'from' | 'to', compId: string, pin: string): void => {
    const component = byId.get(compId);
    if (!component) {
      issues.push({ severity: 'error', code: 'UNKNOWN_WIRE_COMPONENT', message: `${wire.id}: ${side} references missing ${compId}` });
      return;
    }
    if (component.type === 'breadboard') {
      if (!isValidHole(pin)) {
        issues.push({ severity: 'error', code: 'INVALID_WIRE_HOLE', message: `${wire.id}: ${side} pin ${pin} is not a valid breadboard hole` });
      }
    } else if (!COMPONENT_PINS[component.type].includes(pin)) {
      issues.push({ severity: 'error', code: 'INVALID_WIRE_PIN', message: `${wire.id}: ${side} pin ${pin} is not valid for ${component.type}` });
    }
  };

  for (const wire of data.w) {
    if (seen.has(wire.id)) {
      issues.push({ severity: 'error', code: 'DUPLICATE_WIRE_ID', message: `Duplicate wire id ${wire.id}` });
    }
    seen.add(wire.id);
    checkEndpoint(wire, 'from', wire.fromComp, wire.fromPin);
    checkEndpoint(wire, 'to', wire.toComp, wire.toPin);
    if (wire.style !== 'ortho') {
      issues.push({ severity: 'error', code: 'INVALID_WIRE_STYLE', message: `${wire.id}: unsupported style ${String(wire.style)}` });
    }
    if (!HEX_COLOR.test(wire.color)) {
      issues.push({ severity: 'error', code: 'INVALID_WIRE_COLOR', message: `${wire.id}: invalid color ${wire.color}` });
    }
    for (const point of wire.waypoints ?? []) {
      if (!isFiniteNumber(point.x) || !isFiniteNumber(point.y)) {
        issues.push({ severity: 'error', code: 'INVALID_WAYPOINT', message: `${wire.id}: non-finite waypoint` });
      }
    }
  }
}

export function validateCircuit(data: CircuitData): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (data.v !== '1') {
    issues.push({ severity: 'warning', code: 'UNEXPECTED_SCHEMA_VERSION', message: `Unexpected schema version ${data.v}` });
  }
  if (!Number.isInteger(data.n)) {
    issues.push({ severity: 'warning', code: 'INVALID_METADATA', message: `Unexpected metadata n=${String(data.n)}` });
  }
  const byId = checkComponents(data, issues);
  checkWires(data, byId, issues);
  return issues;
}
