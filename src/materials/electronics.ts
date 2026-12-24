import {
  EquirectangularReflectionMapping,
  CanvasTexture,
  MeshStandardMaterial,
  SRGBColorSpace,
} from 'three';
import type { Finish } from '../models/electronics/geometry';

function print(finish: Finish) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Missing canvas');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = finish.split(':')[1] ?? '';
  if (finish.startsWith('wrap:')) {
    ctx.fillStyle = '#161821';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = '#b8bdc8';
    ctx.fillRect(188, 0, 136, 512);
    for (const y of [85, 256, 427]) {
      ctx.fillStyle = '#21232b';
      ctx.beginPath();
      ctx.roundRect(221, y - 9, 70, 18, 9);
      ctx.fill();
    }
    ctx.font = 'bold 62px sans-serif';
    ctx.fillStyle = '#c4c7cd';
    for (const x of [72, 444, 728, 914]) {
      for (const y of [130, 382]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(text, 0, 0, 219);
        ctx.restore();
      }
    }
  } else if (finish === 'shadow') {
    ctx.scale(1024, 512);
    const grad = ctx.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    grad.addColorStop(0, '#0009');
    grad.addColorStop(0.55, '#0005');
    grad.addColorStop(1, '#0000');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1, 1);
  } else {
    ctx.font = 'bold 320px monospace';
    ctx.fillStyle = '#969791';
    ctx.fillText(text, 512, 256, 935);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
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
export function finishMaterial(finish: Finish, studio: CanvasTexture) {
  const metal = finish === 'metal';
  const transparent = finish.startsWith('ink:') || finish === 'shadow';
  return new MeshStandardMaterial({
    vertexColors: true,
    metalness: metal ? 0.86 : 0,
    envMap: metal || finish.startsWith('wrap:') ? studio : null,
    envMapIntensity: metal ? 0.84 : 0.52,
    roughness: metal
      ? 0.24
      : finish.startsWith('wrap:')
        ? 0.24
        : finish === 'epoxy' || finish === 'rubber'
          ? 0.69
          : 0.32,
    map: transparent || finish.startsWith('wrap:') ? print(finish) : null,
    transparent,
    depthWrite: !transparent,
  });
}
