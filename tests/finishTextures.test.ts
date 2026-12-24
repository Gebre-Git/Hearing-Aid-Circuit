import { expect, it } from 'vitest';
import { finishCacheKey, PRINT_SPEC } from '../src/materials/electronics';

it('keys finish textures by mode, text and every visual parameter', () => {
  expect(finishCacheKey('wrap:10 µF')).toBe(finishCacheKey('wrap:10 µF'));
  expect(finishCacheKey('wrap:10 µF')).not.toBe(finishCacheKey('wrap:100 µF'));
  expect(finishCacheKey('ink:LM386')).not.toBe(finishCacheKey('ink:DUAL OP AMP'));
  expect(finishCacheKey('shadow')).not.toBe(finishCacheKey('ink:shadow'));
  expect(finishCacheKey('shadow')).toContain(JSON.stringify(PRINT_SPEC.shadow));
  expect(finishCacheKey('ink:103')).toContain(JSON.stringify(PRINT_SPEC.ink));
  expect(finishCacheKey('wrap:10 µF')).toContain(JSON.stringify(PRINT_SPEC.wrap));
});
