import { create } from 'zustand';
import { circuitModel } from '../simulation/circuit';
import { silent, type Reading, type Settings, type Source } from '../simulation/dsp';
import workletUrl from '../simulation/processor.ts?worker&url';

interface State {
  status: 'off' | 'starting' | 'on';
  source: Source;
  settings: Settings;
  reading: Reading;
  error: string;
}
export const useSimulation = create<State>(() => ({
  status: 'off',
  source: 'demo',
  error: '',
  reading: silent,
  settings: { gainDb: 0, volume: 0.25, monitor: false, threshold: 0.14 },
}));

interface Session {
  context: AudioContext;
  stream?: MediaStream;
  node?: AudioWorkletNode;
  master?: GainNode;
}
let current: Session | undefined;
const release = (stream?: MediaStream) =>
  stream?.getTracks().forEach((track) => {
    track.stop();
  });

export function stop(error = '') {
  const previous = current;
  current = undefined;
  useSimulation.setState((s) => ({
    status: 'off',
    error,
    reading: silent,
    settings: { ...s.settings, monitor: false },
  }));
  if (!previous) return;
  const { context, stream, node, master } = previous;
  release(stream);
  node?.port.close();
  const close = () => {
    node?.disconnect();
    master?.disconnect();
    if (context.state !== 'closed') void context.close();
  };
  if (master && context.state === 'running') {
    master.gain.setTargetAtTime(0, context.currentTime, 0.006);
    setTimeout(close, 45);
  } else close();
}

export function selectSource(source: Source) {
  stop();
  useSimulation.setState({ source });
}

export function update(changes: Partial<Settings>) {
  const settings = { ...useSimulation.getState().settings, ...changes };
  useSimulation.setState({ settings });
  current?.node?.port.postMessage(settings);
}

export async function start() {
  if (current) return;
  const { source } = useSimulation.getState();
  useSimulation.setState({ status: 'starting', error: '' });
  let session: Session | undefined;
  try {
    if (!window.isSecureContext || !window.AudioWorkletNode)
      throw new Error('Audio needs a supported browser on HTTPS or localhost.');
    const context = new AudioContext({ latencyHint: 'interactive' });
    session = { context };
    current = session;
    const active = session;
    await context.resume();
    if (current !== active) return;
    // Vite injects importScripts into development worker URLs. Worklets require ESM.
    await context.audioWorklet.addModule(import.meta.env.DEV ? '/src/simulation/processor.ts' : workletUrl);
    if (current !== active) return;
    if (source === 'microphone') {
      if (!navigator.mediaDevices?.getUserMedia)
        throw new Error('No microphone access here. Use Demo instead.');
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      if (current !== active) {
        release(stream);
        return;
      }
      active.stream = stream;
      for (const track of stream.getTracks())
        track.onended = () => {
          if (current === active) stop('Microphone disconnected. Reconnect it or use Demo.');
        };
    }
    const { settings } = useSimulation.getState();
    const node = new AudioWorkletNode(context, 'hearing-circuit', {
      numberOfInputs: source === 'demo' ? 0 : 1,
      outputChannelCount: [1],
      channelCount: 1,
      channelCountMode: 'explicit',
      processorOptions: { ...settings, source, model: circuitModel() },
    });
    active.node = node;
    node.onprocessorerror = () => {
      if (current === active) stop('Audio processor stopped. Power on to retry.');
    };
    node.port.onmessage = (event: MessageEvent<Reading>) => {
      if (current !== active) return;
      if (event.data.tripped) {
        stop('Monitoring stopped after sustained high levels. Use headphones and lower gain.');
        return;
      }
      useSimulation.setState({ reading: event.data });
    };
    const master = context.createGain();
    active.master = master;
    if (active.stream) context.createMediaStreamSource(active.stream).connect(node);
    node.connect(master).connect(context.destination);
    useSimulation.setState({ status: 'on' });
  } catch (e) {
    if (current !== session) return;
    const message =
      e instanceof DOMException && e.name === 'NotAllowedError'
        ? 'Microphone permission denied. Allow access in your browser or use Demo.'
        : e instanceof DOMException && ['NotFoundError', 'NotReadableError'].includes(e.name)
          ? 'Microphone unavailable. Check your device or use Demo.'
          : e instanceof Error
            ? e.message
            : 'Audio could not start. Try Demo.';
    stop(message);
  }
}
