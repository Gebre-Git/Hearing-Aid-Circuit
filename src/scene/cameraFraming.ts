export const CAMERA_FOV = 30;
export const CAMERA_MIN_DISTANCE = 20;
export const CAMERA_MAX_DISTANCE = 1200;
/** Covers battery holder, populated breadboard, upright KY-038 and speaker with modest margins. */
export const ASSEMBLY_TARGET = { x: -8, y: 10, z: 0 } as const;
const HORIZONTAL_SPAN_MM = 244;
const VERTICAL_SPAN_MM = 104;

/** Required camera distance for a given viewport, in mm. */
export function framingFit(width: number, height: number): number {
  const aspect = width / height;
  const span = Math.max(HORIZONTAL_SPAN_MM / aspect, VERTICAL_SPAN_MM);
  return span / (2 * Math.tan((CAMERA_FOV * Math.PI) / 360));
}

/** Preserves user orbit direction and zoom ratio across resizes. */
export function resizeDistance(current: number, fit: number, previousFit: number): number {
  const distance = previousFit > 0 ? current * (fit / previousFit) : fit;
  return Math.min(CAMERA_MAX_DISTANCE, Math.max(CAMERA_MIN_DISTANCE, distance));
}
