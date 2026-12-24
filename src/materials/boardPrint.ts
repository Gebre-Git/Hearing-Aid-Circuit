import { CanvasTexture, SRGBColorSpace } from 'three';
import { BREADBOARD_SPEC as b, PRINT as p, columnX, mainRowZ, railZ } from '../data/breadboardSpec';

/** One diffuse atlas mapped directly onto the molded deck in board coordinates. */
export function boardPrint() {
  const canvas = document.createElement('canvas');
  canvas.width = 4096;
  canvas.height = Math.round(canvas.width * b.width / b.length);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create breadboard texture');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(canvas.width / b.length, canvas.height / b.width);
  for (const row of b.railRows) {
    const positive = row === 'tp' || row === 'bp';
    ctx.fillStyle = positive ? '#e12343' : '#087dbb';
    const z = railZ(row) + (positive ? -1 : 1) * p.stripeOffset;
    ctx.fillRect(-p.stripeLength / 2, z - p.stripeWidth / 2, p.stripeLength, p.stripeWidth);
  }
  ctx.fillStyle = '#4c4841';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${String(p.fontSize)}px Arial, sans-serif`;
  ctx.rotate(-Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const row of b.mainRows) ctx.fillText(row, -mainRowZ(row), side * p.lettersX);
    for (let column = 1; column <= b.columns; column++) {
      if (column === 1 || column % 5 === 0) {
        ctx.fillText(String(column), side * p.numbersZ, columnX(column), p.fontSize);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
