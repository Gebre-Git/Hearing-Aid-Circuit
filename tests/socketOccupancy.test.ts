import { expect, it } from 'vitest';
import { circuitData } from '../src/data/circuitData';
import {
  analyzeOccupancy,
  equivalentHoles,
  placementDiagnostics,
  physicalSocketId,
  spanMm,
  terminalStripId,
} from '../src/utils/socketOccupancy';
import type { BreadboardHoleId } from '../src/types/circuit';

const report = analyzeOccupancy(circuitData);
const at = (holeId: BreadboardHoleId) => report.sockets.get(physicalSocketId(holeId)) ?? [];

it('recognizes mounted IC pins and existing breadboard wire endpoints', () => {
  expect(at('F26')).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'mounted', componentId: 'c_3', pinId: 'n1' }),
  ]));
  expect(at('E12')).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'mounted', componentId: 'c_2', pinId: 'out' }),
  ]));
  expect(at('E13')).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'wire', wireId: 'w_66' }),
  ]));
  expect(report.wires.some((w) => w.wireId === 'w_66' && w.holeId === 'E13')).toBe(true);
});

it('measures physical spans and identifies terminal strips', () => {
  expect(spanMm('A3', 'C3')).toBeCloseTo(5.08, 6);
  expect(spanMm('G26', 'J25')).toBeCloseTo(8.03, 2);
  expect(terminalStripId('J16')).toBe(terminalStripId('F16'));
  expect(terminalStripId('A12')).not.toBe(terminalStripId('F12'));
});

it('detects normal shared occupancy at J15 without a mounted-pin collision', () => {
  const occupants = at('J15');
  expect(occupants).toHaveLength(2);
  expect(occupants).toEqual(expect.arrayContaining([
    expect.objectContaining({ kind: 'mounted', componentId: 'c_45', pinId: 'pos' }),
    expect.objectContaining({ kind: 'wire', wireId: 'w_46' }),
  ]));
  expect(report.conflicts).toEqual(expect.arrayContaining([
    expect.objectContaining({ socketId: physicalSocketId('J15'), severity: 'shared' }),
  ]));
  expect(report.conflicts.some((c) => c.severity === 'collision')).toBe(false);
});

it('prevents double occupancy of aliased physical rail sockets', () => {
  expect(physicalSocketId('tp_5')).toBe(physicalSocketId('tp_6'));
  const reserved = analyzeOccupancy(circuitData, ['tp_5']);
  const candidates = equivalentHoles('tp_6', reserved);
  const alias = candidates.find((c) => c.holeId === 'tp_6');
  expect(alias?.status).toBe('reserved');
  expect(placementDiagnostics('tp_6', 'tn_6', reserved).status).toBe('reserved');
  expect(placementDiagnostics('tp_4', 'tn_5', reserved).status).toBe('ok');
  const doubleReserved = analyzeOccupancy(circuitData, ['tp_5', 'tp_6']);
  expect(doubleReserved.conflicts).toEqual(expect.arrayContaining([
    expect.objectContaining({ socketId: physicalSocketId('tp_5'), severity: 'collision' }),
  ]));
});

it('lists equivalent strip holes without altering connectivity', () => {
  const before = JSON.stringify(circuitData);
  const candidates = equivalentHoles('G26', report);
  expect(candidates.length).toBe(5);
  expect(candidates[0]?.holeId).toBe('G26');
  expect(candidates.every((c) => c.stripId === '26:lower')).toBe(true);
  expect(candidates.find((c) => c.holeId === 'J25')).toBeUndefined();
  expect(placementDiagnostics('F26', 'J25', report).status).toBe('occupied');
  expect(JSON.stringify(circuitData)).toBe(before);
});
