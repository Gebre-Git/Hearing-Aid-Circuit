export const CAMERA_FOV = 30;
export const CAMERA_MIN_DISTANCE = 20;

/** Required camera distance for a given viewport, in mm. */
export function framingFit(width: number, height: number, dev: boolean): number {
  const aspect = width / height;
  const span = Math.max((dev ? 252 : 128) / aspect, dev ? 118 : 81);
  return span / (2 * Math.tan((CAMERA_FOV * Math.PI) / 360));
}

/** Preserves user orbit direction and zoom ratio across resizes. */
export function resizeDistance(current: number, fit: number, previousFit: number, maxDistance: number): number {
  const ratio = previousFit > 0 ? fit / previousFit : 1;
  return Math.min(maxDistance, Math.max(CAMERA_MIN_DISTANCE, current * ratio));
}
