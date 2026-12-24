import { Mesh, Raycaster, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { BREADBOARD_SPEC as board, insertionPosition as at, SOCKET } from '../src/data/breadboardSpec';
import { buildBreadboard } from '../src/models/breadboard/body';
import { circuitData } from '../src/data/circuitData';
import type { BreadboardColumn, BreadboardHoleId } from '../src/types/circuit';

const columns = Array.from({ length: board.columns }, (_, i) => (i + 1) as BreadboardColumn);

it('centers the terminal array around both axes with a three-pitch E–F span', () => {
  const rows = board.mainRows.map(row => at(`${row}1`).z);
  rows.forEach((z, i) => {
    expect(z).toBeCloseTo(-Number(rows[9 - i]));
    if (i) expect(z - Number(rows[i - 1])).toBeCloseTo(i === 5 ? 7.62 : 2.54);
  });
  for (const column of columns) {
    expect(at(`A${String(column)}` as BreadboardHoleId).x).toBeCloseTo((column - 15.5) * 2.54);
  }
});

it('places five groups of five contacts per rail, mirrored across the board', () => {
  for (const row of board.railRows) {
    const xs = columns.map(column => at(`${row}_${String(column)}` as BreadboardHoleId).x);
    const unique = [...new Set(xs)];
    expect(unique).toHaveLength(25);
    unique.forEach((x, i) => {
      expect(x).toBeCloseTo((i + Math.floor(i / 5) - 14) * 2.54);
    });
    xs.forEach((x, i) => {
      if ((i + 1) % 6 === 0) expect(x).toBe(xs[i - 1]);
    });
  }
  expect(at('tp_1').z).toBe(-at('bn_1').z);
  expect(at('tn_1').z).toBe(-at('bp_1').z);
  expect(at('tn_1').z - at('tp_1').z).toBeCloseTo(2.54);
  expect(at('A1').z - at('tn_1').z).toBeCloseTo(7.62);
});

function referencedHoles() {
  const ids = new Set<BreadboardHoleId>();
  for (const component of circuitData.c) {
    for (const pin of component.mounted ?? []) ids.add(pin.holeId);
  }
  for (const wire of circuitData.w) {
    if (wire.fromComp === 'c_1') ids.add(wire.fromPin as BreadboardHoleId);
    if (wire.toComp === 'c_1') ids.add(wire.toPin as BreadboardHoleId);
  }
  return ids;
}

it('gives all referenced IDs distinct, finite surface anchors inside the case', () => {
  const ids = referencedHoles();
  const anchors = new Set<string>();
  for (const id of ids) {
    const { x, y, z } = at(id);
    expect(Math.abs(x)).toBeLessThan(board.length / 2);
    expect(Math.abs(z)).toBeLessThan(board.width / 2);
    expect(y).toBe(board.topY);
    anchors.add(JSON.stringify([x, z]));
  }
  expect(anchors.size).toBe(ids.size);
});

it('leaves an open path from every referenced anchor to its socket floor', () => {
  const { plastic, metal } = buildBreadboard();
  const meshes = [new Mesh(plastic), new Mesh(metal)];
  const ray = new Raycaster();
  ray.ray.direction.set(0, -1, 0);
  for (const id of referencedHoles()) {
    const { x, y, z } = at(id);
    ray.ray.origin.set(x, y + 1, z);
    expect(ray.intersectObjects(meshes)[0]?.point.y, id).toBeCloseTo(y - SOCKET.depth);
  }

  // Mid-channel, between sockets and at the first blank rail pitch.
  for (const [point, height] of [
    [new Vector3(0, board.topY + 1, 0), board.topY - board.channelDepth],
    [new Vector3(0, board.topY + 1, at('A1').z), board.topY],
    [new Vector3(at('tp_5').x + board.pitchMm, board.topY + 1, at('tp_5').z), board.topY],
  ] as const) {
    ray.ray.origin.copy(point);
    expect(ray.intersectObjects(meshes)[0]?.point.y).toBeCloseTo(height);
  }
});
