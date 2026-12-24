import type { BreadboardColumn, BreadboardHoleId, BreadboardMainRow } from '../types/circuit';

/**
 * Physical reference for the future 3D scene: all world coordinates are millimeters (mm).
 * Standard 30-column solderless breadboard on a 2.54 mm (0.1 in) hole grid.
 * Rail offsets are nominal modeling conventions, not measurements of the physical board.
 */
export const BREADBOARD_SPEC = {
  columns: 30,
  pitchMm: 2.54,
  mainRows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const,
  railRows: ['tp', 'tn', 'bp', 'bn'] as const,
  /** Center trough gap between rows E and F (3 pitches). */
  troughMm: 3 * 2.54,
  /** Distance from the nearest main row to its adjacent power rail row. */
  railGapMm: 2 * 2.54,
  /** Distance between the + and - rows of a power rail. */
  railRowSpacingMm: 2.54,
} as const;

const MAIN_ROW_INDEX: Record<BreadboardMainRow, number> = {
  A: 0, B: 1, C: 2, D: 3, E: 4,
  F: 5, G: 6, H: 7, I: 8, J: 9,
};

const HALF_MAIN_SPAN_MM = (9 * BREADBOARD_SPEC.pitchMm + BREADBOARD_SPEC.troughMm) / 2;

/**
 * Returns the nominal hole center on the breadboard plane in millimeters,
 * with column 1 at x = -halfWidth and the main grid centered at z = 0.
 */
export function holeToMillimeters(holeId: BreadboardHoleId): { x: number; z: number } {
  const p = BREADBOARD_SPEC.pitchMm;
  const match = /^([A-J]|tp|tn|bp|bn)_?(\d{1,2})$/.exec(holeId);
  if (!match) throw new Error(`Invalid breadboard hole: ${holeId}`);

  const [, row, columnText] = match;
  const column = Number(columnText) as BreadboardColumn;
  const x = (column - 1) * p - ((BREADBOARD_SPEC.columns - 1) * p) / 2;

  if (row && row in MAIN_ROW_INDEX) {
    const index = MAIN_ROW_INDEX[row as BreadboardMainRow];
    const z = index * p + (index >= 5 ? BREADBOARD_SPEC.troughMm - p : 0) - HALF_MAIN_SPAN_MM;
    return { x, z };
  }

  const outerRail = BREADBOARD_SPEC.railGapMm + BREADBOARD_SPEC.railRowSpacingMm;
  const isTop = row === 'tp' || row === 'tn';
  const distance = row === 'tp' || row === 'bn' ? outerRail : BREADBOARD_SPEC.railGapMm;
  return { x, z: (isTop ? -HALF_MAIN_SPAN_MM : HALF_MAIN_SPAN_MM) + (isTop ? -distance : distance) };
}
