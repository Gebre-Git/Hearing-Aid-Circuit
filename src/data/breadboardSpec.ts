import type { BreadboardHoleId, BreadboardMainRow, BreadboardRailRow } from '../types/circuit';

const pitchMm = 2.54;

/** Inferred dimensions in mm. X increases with column, Z with row, Y upwards. */
export const BREADBOARD_SPEC = {
  columns: 30,
  pitchMm,
  mainRows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'],
  railRows: ['tp', 'tn', 'bp', 'bn'],
  troughMm: 3 * pitchMm,
  railGapMm: 3 * pitchMm,
  railRowSpacingMm: pitchMm,
  railGroupSize: 5,
  length: 83,
  width: 55,
  mainWidth: 35,
  seam: 0.16,
  topY: 9.5,
  backing: 1,
  channelWidth: 2.35,
  channelDepth: 3.3,
} as const;

const board = BREADBOARD_SPEC;
const HALF_MAIN_SPAN_MM = (8 * pitchMm + board.troughMm) / 2;

export function mainRowZ(row: BreadboardMainRow) {
  const index = board.mainRows.indexOf(row);
  const distance = HALF_MAIN_SPAN_MM - Math.min(index, 9 - index) * pitchMm;
  return index < 5 ? -distance : distance;
}

export function railZ(row: BreadboardRailRow) {
  const inner = HALF_MAIN_SPAN_MM + board.railGapMm;
  const distance = row === 'tp' || row === 'bn' ? inner + board.railRowSpacingMm : inner;
  return row === 'tp' || row === 'tn' ? -distance : distance;
}

export function columnX(column: number) {
  return (column - (board.columns + 1) / 2) * pitchMm;
}

/** Every sixth logical ID aliases the previous socket. See circuit-analysis §6. */
export function railX(column: number) {
  const gap = column % (board.railGroupSize + 1) === 0;
  return columnX(column + 0.5 - Number(gap));
}

/** Socket center on the plastic surface, ready for component or wire placement. */
export function insertionPosition(holeId: BreadboardHoleId) {
  if (!/^(?:[A-J]|[tb][pn]_)(?:[1-9]|[12]\d|30)$/.test(holeId)) {
    throw new Error(`Invalid breadboard hole: ${holeId}`);
  }
  const [row, number] = holeId.split('_');
  if (number !== undefined) {
    return { x: railX(Number(number)), y: board.topY, z: railZ(row as BreadboardRailRow) };
  }
  return {
    x: columnX(Number(holeId.slice(1))),
    y: board.topY,
    z: mainRowZ(holeId.charAt(0) as BreadboardMainRow),
  };
}

export function holeToMillimeters(holeId: BreadboardHoleId) {
  const { x, z } = insertionPosition(holeId);
  return { x, z };
}

/** Square section widths and depths below the insertion plane. */
export const SOCKET = {
  mouth: 2.16,
  corner: 0.12,
  shoulder: 1.06,
  shoulderDepth: 0.42,
  lip: 1.88,
  throat: 0.94,
  lipDepth: 0.047,
  taperDepth: 0.49,
  wallDepth: 1.12,
  depth: 4.8,
  springWidth: 0.64,
  springGap: 0.34,
  springDepth: 1.32,
} as const;

export const MOLD = {
  bevel: 0.26,
  corner: 0.48,
  backingInset: 0.85,
  latchX: 25.4,
  latchHeight: 4.6,
  latchWidth: 1.95,
  latchDepth: 2.15,
  latchNeck: 1.35,
  clearance: 0.13,
} as const;

export const PRINT = {
  lettersX: 39.32,
  numbersZ: 16.22,
  fontSize: 1.85,
  stripeOffset: 1.96,
  stripeWidth: 0.38,
  stripeLength: 74,
} as const;
