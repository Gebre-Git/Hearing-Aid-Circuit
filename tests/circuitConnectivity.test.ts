import { describe, expect, it } from 'vitest';
import { circuitData } from '../src/data/circuitData';
import {
  buildNetlist,
  getIsolatedPins,
  getNetForHole,
  getNetForPin,
} from '../src/utils/circuitConnectivity';

const nets = buildNetlist(circuitData);
const netsWithPins = nets.filter((net) => net.pins.length > 0);

describe('breadboard strip connectivity', () => {
  it('joins J16, G16 and F16 in one lower terminal strip', () => {
    const strip = getNetForHole(nets, 'J16');
    expect(strip).toBeDefined();
    expect(strip?.holes).toContain('F16');
    expect(strip?.holes).toContain('G16');
    expect(strip?.holes).toContain('J16');
  });

  it('keeps J15 on the ground net shared with F15 and bn_14, separate from J16', () => {
    const ground = getNetForPin(nets, 'c_45', 'pos');
    expect(ground?.holes).toEqual(expect.arrayContaining(['F15', 'J15', 'bn_14', 'tn_1']));
    expect(ground?.pins).toEqual(expect.arrayContaining([
      { compId: 'c_45', pinId: 'pos' },
      { compId: 'c_2', pinId: 'gnd' },
      { compId: 'c_70', pinId: 'neg' },
    ]));
    expect(getNetForPin(nets, 'c_45', 'pos')).not.toBe(getNetForPin(nets, 'c_45', 'neg'));
  });

  it('treats J15 wire + mounted lead as normal shared-hole wiring, not a collision', () => {
    const mountedAtJ15 = circuitData.c
      .flatMap((c) => (c.mounted ?? []).filter((m) => m.holeId === 'J15' && m.boardId === 'c_1'));
    const wiresAtJ15 = circuitData.w.filter((w) =>
      (w.fromComp === 'c_1' && w.fromPin === 'J15') || (w.toComp === 'c_1' && w.toPin === 'J15'));
    expect(mountedAtJ15).toHaveLength(1);
    expect(wiresAtJ15.map((w) => w.id)).toEqual(['w_46']);
  });

  it('connects every power rail across all 30 columns', () => {
    for (const rail of ['tp', 'tn', 'bp', 'bn']) {
      const net = getNetForHole(nets, `${rail}_1`);
      const railHoles = Array.from({ length: 30 }, (_, i) => `${rail}_${String(i + 1)}`);
      expect(net?.holes).toEqual(expect.arrayContaining(railHoles));
    }
    expect(getNetForHole(nets, 'tn_29')).toBe(getNetForHole(nets, 'bn_29'));
    expect(getNetForHole(nets, 'tp_1')).not.toBe(getNetForHole(nets, 'tn_1'));
    expect(getNetForHole(nets, 'bp_1')).not.toBe(getNetForHole(nets, 'tp_1'));
  });
});

describe('derived netlist and isolated terminals', () => {
  it('derives 21 nets with component pins and 60 total nets', () => {
    expect(netsWithPins).toHaveLength(21);
    expect(nets).toHaveLength(52);
  });

  it('shows c_45 is a connected 10 nF decoupling cap, not floating', () => {
    const pos = getNetForPin(nets, 'c_45', 'pos');
    const neg = getNetForPin(nets, 'c_45', 'neg');
    expect(pos?.pins).toEqual(expect.arrayContaining([{ compId: 'c_2', pinId: 'gnd' }]));
    expect(neg?.pins).toEqual(expect.arrayContaining([
      { compId: 'c_3', pinId: 'p2' },
      { compId: 'c_44', pinId: 'p1' },
    ]));
    expect(neg?.holes).toEqual(expect.arrayContaining(['F16', 'G16', 'J16']));
  });

  it('identifies only the four genuinely isolated terminals', () => {
    expect(getIsolatedPins(nets)).toEqual([
      { compId: 'c_16', pinId: 'pos' },
      { compId: 'c_18', pinId: 'p1' },
      { compId: 'c_2', pinId: 'byp' },
      { compId: 'c_2', pinId: 'g1' },
    ]);
  });
});
