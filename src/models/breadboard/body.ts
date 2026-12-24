import { BREADBOARD_SPEC as b, MOLD as m, mainRowZ, railZ } from '../../data/breadboardSpec';
import { rectangle, Surface, type Point } from './Surface';
import { addSockets } from './sockets';

const half = b.length / 2;
const base = b.backing;
const channelY = b.topY - b.channelDepth;
const railCenter = (railZ('bp') + railZ('bn')) / 2;
const mainCenter = (mainRowZ('F') + mainRowZ('J')) / 2;

// A small flat on each corner, with a rolled edge around the entire perimeter.
function outline(y: number, low: number, high: number, inset: number): Point[] {
  const x = half - inset;
  const a = low + inset, d = high - inset;
  const r = m.corner;
  return [
    [-x, y, a + r], [-x, y, d - r], [-x + r, y, d], [x - r, y, d],
    [x, y, d - r], [x, y, a + r], [x - r, y, a], [-x + r, y, a],
  ];
}

function deck(surface: Surface, low: number, high: number, center: number, rail: boolean) {
  const top = b.topY;
  const rim = (inset: number, drop: number) => outline(top - drop, low, high, inset);
  const outer = rim(m.bevel, 0);
  const inner = rectangle(0, top, center, b.pitchMm * (b.columns - Number(rail)),
    b.pitchMm * (rail ? 2 : 5));
  // Join the octagonal rim to the rectangular perforated field.
  inner.forEach((point, i) => {
    const next = inner[(i + 1) % 4];
    const a = outer[2 * i], c = outer[2 * i + 1], d = outer[(2 * i + 2) % 8];
    if (a && c && d && next) {
      surface.face([a, c, next, point]);
      surface.face([c, d, next]);
    }
  });
  let previous = outer;
  for (let step = 1; step <= 5; step++) {
    const angle = step * Math.PI / 10;
    const ring = rim(m.bevel * (1 - Math.sin(angle)), m.bevel * (1 - Math.cos(angle)));
    surface.band(ring, previous);
    previous = ring;
  }
  const bottom = outline(base, low, high, 0);
  const foot = outline(base, low, high, m.bevel);
  const lower = outline(base + m.bevel, low, high, 0);
  surface.face(foot.slice().reverse(), 0.65);
  surface.band(foot, lower, 0.55, 0.85);
  bottom.forEach(([x, , z], i) => {
    const next = bottom[(i + 1) % bottom.length];
    if (!next) return;
    const [nx, , nz] = next;
    const channel = z === nz && Math.abs(z) === b.channelWidth / 2;
    const seam = z === nz && Math.abs(z) < b.width / 2 && !channel;
    const slots = i === 2 && high === b.width / 2 ? [-m.latchX, m.latchX]
      : i === 0 && !rail ? [Math.sign(center) * b.mainWidth / 4] : [];
    const start = channel ? channelY : base + m.bevel;
    const end = top - m.bevel;
    const shade = channel ? 0.46 : seam ? 0.24 : 0.86;
    if (!slots.length) {
      surface.face([[x, start, z], [nx, start, nz], [nx, end, nz], [x, end, z]],
        shade, seam ? 0.57 : 1);
      return;
    }
    // Split the side wall around open-bottom keyways.
    const point = (t: number, y: number, depth = 0): Point =>
      i === 0 ? [x + depth, y, t] : [t, y, z - depth];
    const roof = base + m.latchHeight + m.clearance;
    let from = i === 0 ? z : x;
    const to = i === 0 ? nz : nx;
    surface.face([point(from, roof), point(to, roof), point(to, end), point(from, end)]);
    for (const t of slots) {
      const a = t - m.latchWidth / 2 - m.clearance, d = 2 * t - a;
      const depth = m.latchDepth + m.clearance;
      surface.face([point(from, start), point(a, start), point(a, roof), point(from, roof)]);
      const lip = [point(a, start), point(a, roof), point(d, roof), point(d, start)];
      const back = [point(a, start, depth), point(a, roof, depth),
        point(d, roof, depth), point(d, start, depth)];
      surface.band(lip.reverse(), back.reverse(), 0.86, 0.38);
      surface.face(back, 0.38);
      from = d;
    }
    surface.face([point(from, start), point(to, start), point(to, roof), point(from, roof)]);
  });
}

function tab(surface: Surface, x: number, z: number, end: boolean) {
  const profile = (offset: number, width: number, inset = 0) =>
    rectangle(0, base + m.latchHeight / 2, 0, width, m.latchHeight - 2 * inset)
      .map(([u, y, v]): Point => end ? [x + offset, y + v, z + u] : [x + u, y + v, z - offset]);
  const neck = profile(0, m.latchNeck);
  const shoulder = profile(m.latchDepth - m.bevel, m.latchWidth);
  const tip = profile(m.latchDepth, m.latchWidth - m.bevel, m.bevel);
  surface.band(neck, shoulder, 0.71, 1);
  surface.band(shoulder, tip);
  surface.face(tip);
}

export function buildBreadboard() {
  const plastic = new Surface(), metal = new Surface(), backing = new Surface();
  addSockets(plastic, metal);
  for (const sign of [-1, 1]) {
    const split = b.mainWidth / 2;
    const section = (a: number, d: number, center: number, rail: boolean) => {
      deck(plastic, sign > 0 ? a : -d, sign > 0 ? d : -a, sign * center, rail);
    };
    section(b.channelWidth / 2, split - b.seam / 2, mainCenter, false);
    section(split + b.seam / 2, b.width / 2, railCenter, true);
    tab(plastic, sign * m.latchX, -b.width / 2, false);
    tab(plastic, half, sign * railCenter, true);
  }
  tab(plastic, half, 0, true);
  const floor = rectangle(0, channelY, 0, b.length, b.channelWidth);
  const underside = rectangle(0, base, 0, b.length, b.channelWidth);
  plastic.band(underside, floor, 0.75, 0.86);
  plastic.face(floor, 0.62);
  plastic.face(underside.reverse(), 0.65);

  const pad = (y: number, extra = 0) =>
    outline(y, -b.width / 2, b.width / 2, m.backingInset + extra);
  backing.face(pad(0, m.bevel).reverse());
  backing.band(pad(0, m.bevel), pad(m.bevel));
  backing.band(pad(m.bevel), pad(base), 1, 0.78);
  backing.face(pad(base), 0.48);
  return { plastic: plastic.build(), metal: metal.build(), backing: backing.build() };
}
