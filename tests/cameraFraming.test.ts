import { expect, it } from 'vitest';
import { CAMERA_FOV, CAMERA_MIN_DISTANCE, framingFit, resizeDistance } from '../src/scene/cameraFraming';

it('keeps zoom ratio stable across repeated resizes without drift', () => {
  const sizes = [
    [1000, 600], [500, 600], [1000, 600], [400, 800], [1600, 900], [1000, 600],
  ] as const;
  for (const dev of [false, true]) {
    const maxDistance = dev ? 1450 : 650;
    let distance = framingFit(sizes[0][0], sizes[0][1], dev);
    let previous = distance;
    for (const [width, height] of sizes.slice(1)) {
      const fit = framingFit(width, height, dev);
      distance = resizeDistance(distance, fit, previous, maxDistance);
      previous = fit;
    }
    expect(distance).toBeCloseTo(framingFit(1000, 600, dev), 6);
  }
  expect(CAMERA_FOV).toBe(30);
  expect(CAMERA_MIN_DISTANCE).toBe(20);
});

it('preserves user zoom factor and respects distance limits', () => {
  const fit = framingFit(1000, 600, false);
  expect(resizeDistance(fit * 1.5, fit * 2, fit, 650)).toBeCloseTo(fit * 3, 6);
  expect(resizeDistance(10, fit * 2, fit, 650)).toBe(CAMERA_MIN_DISTANCE);
  expect(resizeDistance(600, fit * 2, fit, 650)).toBe(650);
});
