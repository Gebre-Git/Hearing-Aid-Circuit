import {
  EquirectangularReflectionMapping,
  CanvasTexture,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import type { Finish } from '../models/electronics/geometry';

/** All parameters that affect generated finish textures, included in the cache key. */
export const PRINT_SPEC = {
  width: 1024,
  height: 512,
  wrap: {
    background: '#161821',
    stripe: '#b8bdc8',
    stripeX: 188,
    stripeWidth: 136,
    notchX: 221,
    notchWidth: 70,
    notchHeight: 18,
    notchRadius: 9,
    notchYs: [85, 256, 427],
    font: 'bold 62px sans-serif',
    ink: '#c4c7cd',
    textXs: [72, 444, 728, 914],
    textYs: [130, 382],
    maxWidth: 219,
  },
  shadow: {
    stops: [
      [0, '#0009'],
      [0.55, '#0005'],
      [1, '#0000'],
    ],
  },
  ink: {
    font: 'bold 320px monospace',
    color: '#969791',
    x: 512,
    y: 256,
    maxWidth: 935,
  },
} as const;

export type FinishTextures = Map<string, CanvasTexture>;

/** Cache key covers mode, printed text and every visual parameter in PRINT_SPEC. */
export function finishCacheKey(finish: Finish): string {
  const mode = finish.startsWith('wrap:') ? 'wrap' : finish === 'shadow' ? 'shadow' : 'ink';
  const text = finish.includes(':') ? (finish.split(':')[1] ?? '') : '';
  return JSON.stringify([mode, text, PRINT_SPEC]);
}

function print(finish: Finish, textures: FinishTextures) {
  const mode = finish.startsWith('wrap:') ? 'wrap' : finish === 'shadow' ? 'shadow' : 'ink';
  const text = finish.includes(':') ? (finish.split(':')[1] ?? '') : '';
  const key = finishCacheKey(finish);
  const cached = textures.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = PRINT_SPEC.width;
  canvas.height = PRINT_SPEC.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Missing canvas');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (mode === 'wrap') {
    const spec = PRINT_SPEC.wrap;
    ctx.fillStyle = spec.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = spec.stripe;
    ctx.fillRect(spec.stripeX, 0, spec.stripeWidth, canvas.height);
    for (const y of spec.notchYs) {
      ctx.fillStyle = spec.background;
      ctx.beginPath();
      ctx.roundRect(spec.notchX, y - spec.notchHeight / 2, spec.notchWidth, spec.notchHeight, spec.notchRadius);
      ctx.fill();
    }
    ctx.font = spec.font;
    ctx.fillStyle = spec.ink;
    for (const x of spec.textXs) {
      for (const y of spec.textYs) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(text, 0, 0, spec.maxWidth);
        ctx.restore();
      }
    }
  } else if (mode === 'shadow') {
    ctx.scale(canvas.width, canvas.height);
    const grad = ctx.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    for (const [stop, color] of PRINT_SPEC.shadow.stops) grad.addColorStop(stop, color);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1, 1);
  } else {
    const spec = PRINT_SPEC.ink;
    ctx.font = spec.font;
    ctx.fillStyle = spec.color;
    ctx.fillText(text, spec.x, spec.y, spec.maxWidth);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  textures.set(key, map);
  return map;
}

/** Local softbox reflections on metal and shrink wrap only. */
export function softboxes() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Missing canvas');
  ctx.fillStyle = '#15171c';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#a5a39d';
  ctx.fillRect(0, 0, 512, 92);
  ctx.fillStyle = '#ffffff';
  for (const x of [28, 206, 365]) ctx.fillRect(x, 68, 39, 134);
  const map = new CanvasTexture(canvas);
  map.mapping = EquirectangularReflectionMapping;
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function finishMaterial(finish: Finish, studio: CanvasTexture, textures: FinishTextures) {
  const metal = finish === 'metal';
  const transparent = finish.startsWith('ink:') || finish === 'shadow';
  return new MeshStandardMaterial({
    vertexColors: true,
    metalness: metal ? 0.86 : 0,
    envMap: metal || finish === 'pvc' || finish.startsWith('wrap:') ? studio : null,
    envMapIntensity: metal ? 0.84 : 0.52,
    roughness: finish === 'pvc' ? 0.43 : metal
      ? 0.24
      : finish.startsWith('wrap:')
        ? 0.24
        : finish === 'epoxy' || finish === 'rubber'
          ? 0.69
          : 0.32,
    map: transparent || finish.startsWith('wrap:') ? print(finish, textures) : null,
    transparent,
    depthWrite: !transparent,
  });
}
