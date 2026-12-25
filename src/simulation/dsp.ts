import type { CircuitModel } from './circuit';

export interface Settings {
  gainDb: number;
  volume: number;
  monitor: boolean;
  threshold: number;
}
export type Source = 'demo' | 'microphone';
export interface Configuration extends Settings {
  source: Source;
  model: CircuitModel;
}
export const silent = {
  inputRms: 0,
  inputPeak: 0,
  outputRms: 0,
  outputPeak: 0,
  displacement: 0,
  signal: false,
  limited: false,
  tripped: false,
};
export type Reading = typeof silent;
const clamp = (x: number, max = 1) => Math.max(-max, Math.min(max, x));

// Trapezoidal integration of RC dy/dt = x - y. Complementary HP = x - y.
function lowPass(rate: number, rc: number) {
  const alpha = 1 / (1 + 2 * rate * rc);
  let memory = 0;
  return (x: number) => {
    const delta = (x - memory) * alpha;
    const y = memory + delta;
    memory = y + delta;
    return y;
  };
}

/** Deterministic voiced bursts with a changing fundamental and a little breath noise. */
export function demoSource(rate: number) {
  let sample = 0,
    phase = 0,
    seed = 137;
  return () => {
    const time = sample++ / rate;
    const beat = time % 2.4;
    const envelope = beat < 1.8 ? Math.sin((Math.PI * (beat % 0.6)) / 0.6) ** 2 : 0;
    phase = (phase + (179 + 44 * Math.sin(time * 4) + 55 * beat) / rate) % 1;
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const a = phase * 2 * Math.PI;
    return (
      envelope *
      (0.27 * Math.sin(a) +
        0.12 * Math.sin(2 * a) +
        0.07 * Math.sin(3 * a) +
        0.04 * (seed / 4294967296 - 0.5))
    );
  };
}

/** AC volts relative to each stage's quiescent bias. */
export function amplifier(rate: number, m: CircuitModel) {
  const input = lowPass(rate, m.inputRC),
    feedback = lowPass(rate, m.feedbackRC);
  const hp = lowPass(rate, m.interstageHP),
    lp = lowPass(rate, m.interstageLP);
  const coupling = lowPass(rate, m.amplifierRC),
    output = lowPass(rate, m.speakerRC);
  const preRail = Math.min(m.bias, m.supply - m.bias) * 0.8;
  const rail = m.supply * 0.35;
  return (volts: number) => {
    if (rail <= 0) return 0;
    const ac = volts - input(volts);
    const stage1 = preRail * Math.tanh((ac + m.feedbackRatio * (ac - feedback(ac))) / preRail);
    const follower = lp(stage1 - hp(stage1)) * m.interstageScale;
    const driven = rail * Math.tanh((m.lmGain * (follower - coupling(follower))) / rail);
    return driven - output(driven);
  };
}

export class AudioEngine {
  private readonly amplify;
  private readonly demo;
  private readonly cone;
  private readonly smoothing;
  private readonly window;
  private trim = 0;
  private targetTrim = 1;
  private volume = 0;
  private targetVolume = 0;
  private threshold = 0;
  private count = 0;
  private inputEnergy = 0;
  private outputEnergy = 0;
  private inputPeak = 0;
  private outputPeak = 0;
  private hot = 0;
  private hold = 0;
  private tripped = false;
  private limited = false;
  private displacement = 0;
  constructor(
    rate: number,
    private readonly config: Configuration,
  ) {
    this.amplify = amplifier(rate, config.model);
    this.demo = demoSource(rate);
    this.cone = lowPass(rate, 1 / (2 * Math.PI * 260));
    this.smoothing = 1 - Math.exp(-1 / (rate * 0.035));
    this.window = Math.round(rate / 30);
    this.configure(config);
  }
  configure(s: Settings) {
    this.targetTrim = 10 ** (Math.min(12, Math.max(-18, s.gainDb)) / 20);
    this.threshold = s.threshold;
    const live = this.config.source === 'microphone';
    this.targetVolume = live && !s.monitor ? 0 : Math.max(0, clamp(s.volume)) * (live ? 0.045 : 0.16);
  }
  // Meter the simulated speaker terminals before the independent listening control.
  process(input: Float32Array | undefined, out: Float32Array, report: (r: Reading) => void) {
    const { source, model } = this.config;
    for (let i = 0; i < out.length; i++) {
      const x = source === 'demo' ? this.demo() : clamp(input?.[i] ?? 0);
      this.trim += (this.targetTrim - this.trim) * this.smoothing;
      this.volume += (this.targetVolume - this.volume) * this.smoothing;
      const volts = this.amplify(x * model.micScale * this.trim);
      const y = model.supply > 0 ? clamp(volts / (model.supply * 0.35)) : 0;
      this.inputEnergy += x * x;
      this.outputEnergy += y * y;
      this.inputPeak = Math.max(this.inputPeak, Math.abs(x));
      this.outputPeak = Math.max(this.outputPeak, Math.abs(y));
      this.displacement = this.cone(y) * 0.32;
      this.limited ||= Math.abs(y) >= 0.95;
      out[i] = this.tripped ? 0 : this.volume * y;
      if (++this.count === this.window) {
        const inputRms = Math.sqrt(this.inputEnergy / this.count),
          outputRms = Math.sqrt(this.outputEnergy / this.count);
        this.hold = this.inputPeak > this.threshold ? 4 : Math.max(0, this.hold - 1);
        if (source === 'microphone' && this.targetVolume > 0) {
          this.hot = outputRms > 0.65 || inputRms > 0.3 ? this.hot + 1 : 0;
          if (this.hot >= 6) this.tripped = true;
        } else this.hot = 0;
        report({
          inputRms,
          outputRms,
          inputPeak: this.inputPeak,
          outputPeak: this.outputPeak,
          displacement: this.displacement,
          signal: this.hold > 0,
          limited: this.limited,
          tripped: this.tripped,
        });
        this.count = this.inputEnergy = this.outputEnergy = this.inputPeak = this.outputPeak = 0;
        this.limited = false;
      }
    }
  }
}
