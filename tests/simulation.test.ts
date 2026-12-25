import { describe, expect, it } from 'vitest';
import { circuitData } from '../src/data/circuitData';
import { buildNetlist, getNetForPin } from '../src/utils/circuitConnectivity';
import { circuitModel } from '../src/simulation/circuit';
import { amplifier, AudioEngine, demoSource, type Configuration, type Reading } from '../src/simulation/dsp';

const rate = 48000;
const model = circuitModel();
const config: Configuration = {
  source: 'microphone',
  model,
  gainDb: 0,
  threshold: 0.14,
  volume: 0.5,
  monitor: false,
};
function run(engine: AudioEngine, input: Float32Array) {
  const out = new Float32Array(input.length);
  const readings: Reading[] = [];
  engine.process(input, out, (r) => readings.push(r));
  return { out, readings };
}
function tone(hz: number, level: number, seconds = 1) {
  return Float32Array.from(
    { length: rate * seconds },
    (_, i) => level * Math.sin((2 * Math.PI * hz * i) / rate),
  );
}
function peak(data: Float32Array) {
  return data.reduce((p, v) => Math.max(p, Math.abs(v)), 0);
}

describe('electrical model', () => {
  it('follows the actual interstage, buffer and output nets', () => {
    const nets = buildNetlist(circuitData);
    function pins(id: string, pin: string) {
      return getNetForPin(nets, id, pin)
        ?.pins.map((p) => p.compId + '.' + p.pinId)
        .sort();
    }
    expect(pins('c_20', 'ao')).toEqual(['c_20.ao', 'c_27.pos']);
    expect(pins('c_39', 'neg')).toEqual(['c_39.neg', 'c_41.neg']);
    expect(pins('c_41', 'pos')).toEqual(['c_41.pos', 'c_43.p2', 'c_44.p2']);
    expect(pins('c_3', 'n2')).toEqual(['c_3.n2', 'c_48.p1']);
    expect(pins('c_54', 'neg')).toEqual(['c_2.inp', 'c_54.neg']);
    expect(pins('c_65', 'pos')).toEqual(['c_63.neg', 'c_64.neg', 'c_65.pos']);
    expect(model.bias).toBe(3);
    expect(1 + model.feedbackRatio).toBe(48);
    expect(model.speakerRC).toBeCloseTo(0.0016, 8);
  });
  it.each([20, 100, 250, 500, 1000, 3000, 6000])('matches the loaded analog ladder at %i Hz', (hz) => {
    const process = amplifier(rate, model);
    const input = tone(hz, 1e-6, 2);
    const output = input.map((x) => process(x));
    const rms = (data: Float32Array) => Math.sqrt(data.slice(rate).reduce((a, b) => a + b * b, 0) / rate);
    // Independent evaluation of the unfactored analog transfer at the bilinear frequency.
    const w = 2 * rate * Math.tan((Math.PI * hz) / rate);
    const hp = (rc: number) => (w * rc) / Math.hypot(1, w * rc);
    const pre = Math.hypot(1, w * 0.01 * 48) / Math.hypot(1, w * 0.01);
    const a = 47000 / (1 / 10e-6 + 1 / 100e-9),
      b = 47000 * 10e-9;
    const ladder = (w * a) / Math.hypot(1 - w * w * a * b, w * (a + 2 * b));
    const expected = hp(1) * pre * ladder * hp(0.5) * 20 * hp(0.0016);
    expect(rms(output) / rms(input) / expected).toBeCloseTo(1, 3);
  });
  it('rejects DC, has finite supply headroom and becomes silent at zero supply', () => {
    const dc = amplifier(rate, model);
    let last = 0;
    for (let i = 0; i < rate * 6; i++) last = dc(0.001);
    expect(Math.abs(last)).toBeLessThan(0.0001);
    const loud = tone(400, 0.15);
    const drive = (v: number) => peak(loud.map(amplifier(rate, circuitModel(v))));
    expect(drive(0)).toBe(0);
    expect(drive(3)).toBeLessThan(drive(6) * 0.6);
    expect(drive(6)).toBeLessThan(3.3);
  });
});

describe('real-time engine', () => {
  it('produces exact silence at rest and reports real RMS and peak before monitoring', () => {
    const engine = new AudioEngine(rate, config);
    const quiet = run(engine, new Float32Array(rate));
    expect(peak(quiet.out)).toBe(0);
    expect(quiet.readings.at(-1)).toMatchObject({ outputRms: 0, displacement: 0, signal: false });
    const live = run(engine, tone(300, 0.2));
    expect(peak(live.out)).toBe(0);
    expect(live.readings.at(-1)?.inputRms).toBeCloseTo(0.2 / Math.sqrt(2), 5);
    expect(live.readings.at(-1)?.inputPeak).toBeCloseTo(0.2, 5);
    expect(live.readings.at(-1)?.outputRms).toBeGreaterThan(0.1);
    expect(live.readings.at(-1)?.signal).toBe(true);
  });
  it('ramps gain and listening level independently, limiting live playback', () => {
    const engine = new AudioEngine(rate, { ...config, gainDb: -12, monitor: true });
    const input = tone(240, 0.01);
    const low = run(engine, input);
    expect(peak(low.out.slice(0, 48))).toBeLessThan(0.0001);
    engine.configure({ ...config, monitor: true, volume: 1 });
    const full = run(engine, input);
    expect((full.readings.at(-1)?.outputRms ?? 0) / (low.readings.at(-1)?.outputRms ?? 1)).toBeCloseTo(
      3.98,
      1,
    );
    const hot = run(engine, tone(240, 1));
    expect(hot.readings.some((r) => r.limited)).toBe(true);
    expect(peak(hot.out)).toBeLessThanOrEqual(0.045001);
    expect(hot.readings.at(-1)?.tripped).toBe(true);
    expect(peak(hot.out.slice(-rate / 2))).toBe(0);
  });
  it('restarts the same deterministic demo with restrained motion and LED pauses', () => {
    const render = () =>
      run(new AudioEngine(rate, { ...config, source: 'demo' }), new Float32Array(3 * rate));
    const a = render(),
      b = render();
    expect(a.out.every((v, i) => v === b.out[i])).toBe(true);
    expect(peak(a.out)).toBeGreaterThan(0.01);
    expect(peak(a.out)).toBeLessThanOrEqual(0.081);
    expect(a.readings.some((r) => r.signal)).toBe(true);
    expect(a.readings.some((r) => !r.signal)).toBe(true);
    expect(a.readings.some((r) => Math.abs(r.displacement) > 0.05)).toBe(true);
    expect(a.readings.every((r) => Math.abs(r.displacement) <= 0.32)).toBe(true);
    const source = demoSource(rate);
    expect(source()).toBe(0);
  });
});
