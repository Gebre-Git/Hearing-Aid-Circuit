import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { selectSource, start, stop, useSimulation } from '../src/store/simulation';

const close = vi.fn();
const getUserMedia = vi.fn();
const state = useSimulation.getState;

beforeEach(() => {
  vi.stubGlobal('window', { isSecureContext: true, AudioWorkletNode: vi.fn() });
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
  vi.stubGlobal(
    'AudioContext',
    class {
      state = 'running';
      resume = () => Promise.resolve();
      audioWorklet = { addModule: () => Promise.resolve() };
      close = close;
    },
  );
  selectSource('microphone');
});
afterEach(() => {
  stop();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

it.each(['NotAllowedError', 'NotFoundError'])('recovers from %s with monitoring off', async (name) => {
  expect(getUserMedia).not.toHaveBeenCalled();
  getUserMedia.mockRejectedValueOnce(new DOMException('test', name));
  await start();
  expect(getUserMedia).toHaveBeenCalledOnce();
  expect(state().status).toBe('off');
  expect(state().error).toMatch(/Demo/);
  expect(state().settings.monitor).toBe(false);
  expect(close).toHaveBeenCalledOnce();
});

it('stops a late permission grant after switching to demo while starting', async () => {
  const track = { stop: vi.fn() };
  let grant: (() => void) | undefined;
  const pendingStream = new Promise((resolve) => {
    grant = () => {
      resolve({ getTracks: () => [track] });
    };
  });
  getUserMedia.mockReturnValueOnce(pendingStream);
  const pending = start();
  await vi.waitFor(() => {
    expect(getUserMedia).toHaveBeenCalledOnce();
  });
  expect(state().status).toBe('starting');
  selectSource('demo');
  grant?.();
  await pending;
  expect(track.stop).toHaveBeenCalledOnce();
  expect(close).toHaveBeenCalledOnce();
  expect(state()).toMatchObject({
    source: 'demo',
    status: 'off',
    reading: { displacement: 0, signal: false },
  });
});
