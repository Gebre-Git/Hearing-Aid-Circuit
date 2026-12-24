import { BREADBOARD_SPEC as board, SOCKET as s, columnX, mainRowZ, railX, railZ } from '../../data/breadboardSpec';
import { rectangle, Surface } from './Surface';

function socket(plastic: Surface, metal: Surface, x: number, z: number) {
  const ring = (width: number, depth: number) => rectangle(x, board.topY - depth, z, width);
  const mouth = ring(s.mouth, 0);
  const lip = ring(s.lip, s.lipDepth);
  const throat = ring(s.throat, s.taperDepth);
  const wall = ring(s.throat, s.wallDepth);
  const floor = ring(s.throat, s.depth);
  plastic.band(ring(board.pitchMm, 0), mouth);
  plastic.band(mouth, lip, 1, 0.94);
  plastic.band(lip, throat, 0.94, 0.49);
  plastic.band(throat, wall, 0.32, 0.046);
  plastic.band(wall, floor, 0.046, 0.008);
  plastic.face(floor, 0.008);

  // Folded opposed spring leaves. Rotate the clip across the rail bus.
  for (const sign of [-1, 1]) {
    const edge = (gap: number, depth: number) => {
      const dx = sign * gap / 2;
      const dz = sign * s.springWidth / 2;
      const y = board.topY - depth;
      return Math.abs(z) < board.mainWidth / 2
        ? [[x + dx, y, z - dz], [x + dx, y, z + dz]] as const
        : [[x + dz, y, z + dx], [x - dz, y, z + dx]] as const;
    };
    const [a, b] = edge(s.throat, s.wallDepth);
    const [c, d] = edge(s.springGap, s.springDepth);
    const [e, f] = edge(s.throat, s.depth);
    metal.face([[...b], [...a], [...c], [...d]], 0.45, 0.24);
    metal.face([[...d], [...c], [...e], [...f]], 0.18, 0.025);
  }
}

/** Fill the perforated part of a deck including blank pitches between rail groups. */
export function addSockets(plastic: Surface, metal: Surface) {
  for (let i = 1; i <= board.columns; i++) {
    for (const row of board.mainRows) socket(plastic, metal, columnX(i), mainRowZ(row));
    for (const row of board.railRows) {
      const z = railZ(row);
      if (i % (board.railGroupSize + 1)) socket(plastic, metal, railX(i), z);
      else if (i < board.columns) {
        plastic.face(rectangle(railX(i) + board.pitchMm, board.topY, z, board.pitchMm));
      }
    }
  }
}
