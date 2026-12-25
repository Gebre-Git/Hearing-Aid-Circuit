import { AudioEngine, type Configuration, type Reading, type Settings } from './dsp';

// WorkletGlobalScope is separate from the DOM lib used by the React application.
declare const sampleRate: number;
declare class AudioWorkletProcessor {
  readonly port: MessagePort;
}
declare function registerProcessor(name: string, processor: typeof HearingProcessor): void;

class HearingProcessor extends AudioWorkletProcessor {
  private readonly engine;
  constructor(options: { processorOptions: Configuration }) {
    super();
    this.engine = new AudioEngine(sampleRate, options.processorOptions);
    this.port.onmessage = (e: MessageEvent<Settings>) => {
      this.engine.configure(e.data);
    };
  }
  private report = (reading: Reading) => {
    this.port.postMessage(reading);
  };
  process(inputs: Float32Array[][], outputs: Float32Array[][]) {
    const out = outputs[0]?.[0];
    if (out) this.engine.process(inputs[0]?.[0], out, this.report);
    return true;
  }
}
registerProcessor('hearing-circuit', HearingProcessor);
