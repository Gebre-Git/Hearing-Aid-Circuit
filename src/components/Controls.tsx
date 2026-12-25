import { useEffect } from 'react';
import { selectSource, start, stop, update, useSimulation } from '../store/simulation';

function Meter({ label, rms, peak }: { label: string; rms: number; peak: number }) {
  const db = (value: number) => 20 * Math.log10(Math.max(1e-4, value));
  const width = (value: number) => String(Math.max(0, Math.min(100, ((db(value) + 60) * 100) / 60))) + '%';
  return (
    <div className="level" title="RMS bar and peak marker, −60 to 0 dB relative to full scale">
      <span>{label}</span>
      <div
        className="track"
        role="meter"
        aria-label={label}
        aria-valuenow={Math.round(db(rms))}
        aria-valuemin={-80}
        aria-valuemax={0}
      >
        <i style={{ width: width(rms) }} />
        <b style={{ left: width(peak) }} />
      </div>
      <output>{rms === 0 ? '−∞' : rms < 0.001 ? '<−60' : Math.round(db(rms))} dB</output>
    </div>
  );
}

export function Controls() {
  const { source, status, settings, reading, error } = useSimulation();
  const live = source === 'microphone',
    on = status === 'on';
  useEffect(() => {
    const shutdown = () => {
      stop();
    };
    window.addEventListener('pagehide', shutdown);
    return () => {
      window.removeEventListener('pagehide', shutdown);
      stop();
    };
  }, []);
  return (
    <section aria-label="Circuit controls" className="panel">
      <div className="controls">
        <div className="actions">
          <button
            className="power"
            aria-pressed={on}
            onClick={() => {
              if (status === 'off') void start();
              else stop();
            }}
          >
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M12 2v10M6.4 5.5a9 9 0 1 0 11.2 0" />
            </svg>
            {on ? 'Power off' : status === 'starting' ? 'Cancel' : 'Power on'}
          </button>
          <div className="sources">
            <button
              aria-pressed={!live}
              onClick={() => {
                if (live) selectSource('demo');
              }}
            >
              Demo
            </button>
            <button
              aria-pressed={live}
              onClick={() => {
                if (!live) selectSource('microphone');
              }}
            >
              Mic
            </button>
          </div>
        </div>
        <label>
          Gain{' '}
          <output>
            {settings.gainDb > 0 ? '+' : ''}
            {settings.gainDb} dB
          </output>
          <input
            type="range"
            aria-label="Gain"
            min="-18"
            max="12"
            value={settings.gainDb}
            onChange={(e) => {
              update({ gainDb: e.target.valueAsNumber });
            }}
          />
        </label>
        <label>
          Volume <output>{Math.round(settings.volume * 100)}%</output>
          <input
            type="range"
            aria-label="Volume"
            min="0"
            max="100"
            value={Math.round(settings.volume * 100)}
            onChange={(e) => {
              update({ volume: e.target.valueAsNumber / 100 });
            }}
          />
        </label>
        <div className="meters">
          <Meter label="Input" rms={reading.inputRms} peak={reading.inputPeak} />
          <Meter label="Output" rms={reading.outputRms} peak={reading.outputPeak} />
        </div>
      </div>
      <div className="notice">
        <span role="status" className={error ? 'error' : ''}>
          {error ||
            (status === 'starting'
              ? 'Starting audio…'
              : live
                ? on
                  ? settings.monitor
                    ? 'Live monitoring · Use headphones'
                    : 'Live input · Monitoring muted'
                  : 'Power on to request microphone access.'
                : on
                  ? 'Demo · Synthetic microphone signal'
                  : 'Power on to play the demo. No microphone required.')}
        </span>
        {live && on && (
          <button
            className="monitor"
            onClick={() => {
              update({ monitor: !settings.monitor });
            }}
          >
            {settings.monitor ? 'Mute monitor' : 'Monitor with headphones'}
          </button>
        )}
        {reading.limited && <strong>Limiting</strong>}
        <label title="Click the blue module’s screw to cycle the signal LED threshold">
          LED threshold
          <input
            aria-label="LED threshold"
            type="range"
            min="1"
            max="50"
            value={Math.round(settings.threshold * 100)}
            onChange={(e) => {
              update({ threshold: e.target.valueAsNumber / 100 });
            }}
          />
          <output>{Math.round(settings.threshold * 100)}%</output>
        </label>
      </div>
    </section>
  );
}
