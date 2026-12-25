import { expect, it } from 'vitest';
import {
  ASSEMBLY_TARGET,
  CAMERA_FOV,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  framingFit,
  resizeDistance,
} from '../src/scene/cameraFraming';

it('keeps zoom ratio stable across repeated resizes without drift', () => {
  const sizes = [
    [1000, 600], [700, 600], [1000, 600], [800, 900], [1600, 900], [1000, 600],
  ] as const;
  let distance = framingFit(sizes[0][0], sizes[0][1]);
  let previous = distance;
  for (const [width, height] of sizes.slice(1)) {
    const fit = framingFit(width, height);
    distance = resizeDistance(distance, fit, previous);
    previous = fit;
  }
  expect(distance).toBeCloseTo(framingFit(1000, 600), 6);
  expect(ASSEMBLY_TARGET.x).toBeCloseTo(-8);
  expect(CAMERA_FOV).toBe(30);
});

it('preserves user zoom factor and respects distance limits', () => {
  const fit = framingFit(1000, 600);
  expect(resizeDistance(fit * 1.2, fit * 1.5, fit)).toBeCloseTo(fit * 1.8, 6);
  expect(resizeDistance(10, fit * 2, fit)).toBe(CAMERA_MIN_DISTANCE);
  expect(resizeDistance(1000, fit * 2, fit)).toBe(CAMERA_MAX_DISTANCE);
  expect(resizeDistance(100, fit, 0)).toBeCloseTo(fit, 6);
});
