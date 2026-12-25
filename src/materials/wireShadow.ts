import { CanvasTexture, MeshBasicMaterial, PlaneGeometry } from 'three';
import { BREADBOARD_SPEC as board } from '../data/breadboardSpec';
import type { Wire } from '../models/wiring/routes';

/** Bake one soft footprint on the board, consistent with the passive part shadows. */
export function wireShadow(wires: Wire[]) {
  const canvas = document.createElement('canvas');
  const scale = 12;
  canvas.width = board.length * scale;
  canvas.height = board.width * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Missing wire shadow canvas');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(scale, scale);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const { path, radius } of wires) {
    const height = Math.max(...path.map((p) => p.y)) - board.topY;
    ctx.filter = `blur(${String(scale * (0.25 + height * 0.13))}px)`;
    ctx.lineWidth = 2 * radius;
    ctx.beginPath();
    for (const p of path) {
      const h = p.y - board.topY;
      ctx.lineTo(p.x + h * 0.24, p.z + h * 0.14);
    }
    ctx.stroke();
  }
  const map = new CanvasTexture(canvas);
  const material = new MeshBasicMaterial({ map, transparent: true, opacity: 0.24, depthWrite: false });
  const geometry = new PlaneGeometry(board.length, board.width)
    .rotateX(-Math.PI / 2)
    .translate(0, board.topY + 0.015, 0);
  return { map, mesh: { geometry, material, key: 'wire-shadow' } };
}
