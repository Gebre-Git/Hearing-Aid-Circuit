import { anchor } from './placement';
import { addResistor, addCeramic, addElectrolytic } from './passives';
import { shadow, type Parts } from './geometry';

/** Independent inspection samples. No electrical meaning or circuit IDs. */
export function addSamples(parts: Parts) {
  for (const [row, ohms, elevation] of [
    ['G', 10000, 1.7],
    ['J', 47000, 3.4],
    ['B', 100000, 2],
    ['D', 1000, 2.7],
  ] as const) {
    const p1 = anchor(`${row}14`),
      p2 = anchor(`${row}20`);
    addResistor(parts, { p1, p2, ohms, elevation });
    shadow(parts, p1.clone().lerp(p2, 0.5), 12, 5);
  }
  for (const [a, b, uf, tilt] of [
    ['C3', 'C4', 100, -0.13],
    ['C7', 'C8', 10, 0.15],
  ] as const) {
    const pos = anchor(a),
      neg = anchor(b);
    addElectrolytic(parts, { pos, neg, uf, elevation: 3, tilt, bend: 0.55 });
    shadow(parts, pos.clone().lerp(neg, 0.5), 11, 10);
  }
  const pos = anchor('H23'),
    neg = anchor('H24');
  addCeramic(parts, { pos, neg, nf: 10, elevation: 5.4, tilt: 0.08 });
  shadow(parts, pos.clone().lerp(neg, 0.5), 9, 5);
}
