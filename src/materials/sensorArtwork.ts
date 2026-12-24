import { CanvasTexture, SRGBColorSpace } from 'three';
import { chips, header, indicators, pcb, vias } from '../models/ky038/spec';

type Trace = [number, number][];
// Visual routes only. Each face is drawn looking through from the component side.
const front: Trace[] = [
  [
    [-5.94, 32],
    [-5.94, 26.6],
  ],
  [
    [-3.68, 26.65],
    [-3.68, 28.2],
    [-2.1, 29.78],
    [0.35, 30.29],
  ],
  [
    [5.94, 31.8],
    [5.94, 26.5],
  ],
  [
    [3.68, 26.6],
    [3.68, 28.05],
    [2.26, 29.47],
    [0.35, 29.47],
    [0.35, 30.29],
  ],
  [
    [6.15, 21.5],
    [6.15, 23.7],
    [5.94, 23.91],
    [5.94, 25],
  ],
  [
    [4.85, 21.5],
    [4.85, 24.6],
    [3.68, 24.6],
  ],
  [
    [3.58, 21.5],
    [3.58, 23.6],
    [2.33, 24.85],
    [1.12, 24.85],
  ],
  [
    [2.3, 21.5],
    [1.43, 20.64],
    [-4.28, 20.64],
  ],
  [
    [2.3, 15.5],
    [1.58, 15.6],
  ],
  [
    [3.58, 15.5],
    [3.58, 14.9],
    [2.82, 14.14],
    [0, 14.14],
    [-0.97, 15.11],
  ],
  [
    [4.85, 15.5],
    [4.85, 14.48],
    [3.48, 13.1],
    [-0.52, 13.1],
    [-1.78, 14.36],
    [-3.4, 14.36],
    [-4.28, 15.24],
  ],
  [
    [6.12, 15.5],
    [6.12, 12.2],
  ],
  [
    [5.94, 10],
    [5.94, 7.3],
  ],
  [
    [-5.94, 10],
    [-5.94, 7.3],
  ],
  [
    [-3.81, 1.85],
    [-3.81, 7.8],
    [-3.41, 8.2],
  ],
  [
    [3.81, 1.85],
    [3.81, 4.6],
    [4.7, 5.49],
    [5.94, 5.49],
  ],
  [
    [-5.94, 5.32],
    [-5.94, 3.9],
    [-4.6, 2.56],
    [-3.81, 1.85],
  ],
  [
    [-4.28, 17.9],
    [0.9, 17.9],
    [2.35, 19.35],
    [4, 19.35],
  ],
];
const rear: Trace[] = [
  [
    [-3.81, 1.85],
    [-3.81, 10.42],
    [-2.48, 11.75],
    [-2.48, 13.47],
    [-0.97, 14.98],
  ],
  [
    [-1.27, 1.85],
    [-1.27, 4.18],
    [-4.74, 7.65],
    [-4.74, 14.9],
    [-4.28, 15.36],
  ],
  [
    [1.27, 1.85],
    [1.27, 4.02],
    [3.48, 6.23],
    [3.48, 13.1],
  ],
  [
    [3.81, 1.85],
    [5.6, 3.64],
    [5.6, 24.15],
    [0.35, 29.4],
    [0.35, 30.29],
  ],
  [
    [3.48, 13.1],
    [1.58, 15],
    [1.58, 15.6],
  ],
  [
    [1.58, 15.6],
    [1.58, 19.5],
    [0.44, 20.64],
    [-4.28, 20.64],
  ],
  [
    [-4.28, 17.9],
    [-2.63, 17.9],
    [-1.02, 19.51],
    [-1.02, 20.64],
  ],
  [
    [-4.28, 15.36],
    [-5.9, 16.98],
    [-5.9, 25.8],
    [-3.1, 28.6],
    [-1.27, 28.6],
  ],
  [
    [1.12, 24.85],
    [1.12, 28.6],
  ],
  [
    [0.35, 30.29],
    [-1.27, 30.29],
    [-1.27, 28.6],
  ],
  [
    [-3.41, 8.2],
    [-3.41, 10.05],
    [-1.7, 11.76],
    [0.78, 11.76],
    [1.58, 12.56],
    [1.58, 15.6],
  ],
];

export function maskTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to create PCB artwork');
  const ink = '#fff4e6';
  ctx.fillStyle = '#c00c2c';
  ctx.fillRect(0, 0, 2048, 2048);
  ctx.scale(1024 / pcb.width, -2048 / pcb.height);
  ctx.translate(pcb.width / 2, -pcb.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const traces of [front, rear]) {
    for (const trace of traces) {
      ctx.beginPath();
      for (const [x, y] of trace) ctx.lineTo(x, y);
      ctx.lineWidth = 0.37;
      ctx.strokeStyle = '#7d061b';
      ctx.stroke();
      ctx.lineWidth = 0.23;
      ctx.strokeStyle = '#cb2331';
      ctx.stroke();
    }
    for (const [x, y] of vias) {
      for (const [r, color] of [
        [0.41, '#870e20'],
        [0.32, '#c33d40'],
        [0.155, '#380810'],
      ] as const) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    ctx.translate(pcb.width, 0);
  }
  ctx.translate(-pcb.width * 2, 0);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 0.135;
  function label(text: string, x: number, y: number, size = 1.05, vertical = false) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x, y);
    if (vertical) ctx.rotate(Math.PI / 2);
    ctx.scale(1, -1);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${String(size)}px Arial, sans-serif`;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  header.forEach(({ label: text }, i) => {
    label(text, (i - 1.5) * pcb.pitch, 4.45, 1.02, true);
  });
  for (const [x, y, name] of chips) {
    ctx.strokeRect(x - 0.87, y - 1.56, 1.74, 3.12);
    label(name, x, name === 'R1' ? 30.12 : y > 20 ? 27.95 : 3.18, 0.95);
  }
  for (const { name, x } of indicators) {
    ctx.strokeRect(x - 1.12, 8.8, 2.24, 4.43);
    label(name, x - Math.sign(x) * 1.81, 11, 1.05, true);
  }
  label('U1', 0.86, 18.38, 1.21, true);
  label('VR1', -1.23, 18.1, 1.1, true);
  ctx.strokeRect(-6.83, 12.69, 5.1, 10.5);
  ctx.strokeRect(1.7, 16.14, 5.16, 4.32);
  // Baked contact shading confined to the solder mask.
  function shade(x: number, y: number, w: number, h: number) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(x + 0.16, y - 0.1);
    ctx.scale(w, h);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, '#220008b0');
    gradient.addColorStop(0.58, '#22000869');
    gradient.addColorStop(1, '#22000800');
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  for (const [x, y] of chips) shade(x, y, 1.22, 1.9);
  shade(0, 1.7, 7.1, 2.36);
  shade(0, 31.65, 6, 5.4);
  shade(pcb.trimX, pcb.trimY, 4.4, 7.3);
  shade(4.29, 18.34, 3.75, 3.2);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
