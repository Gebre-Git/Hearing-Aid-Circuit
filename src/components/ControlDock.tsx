import { useEffect, useRef, type CSSProperties } from 'react';
import { selectSource, start, stop, update, useSimulation } from '../store/simulation';
import { closePopovers, setMobileSheetOpen, togglePopover, useUi } from '../store/ui';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  CloseIcon,
  HeadphonesIcon,
  MicIcon,
  PowerIcon,
  SlidersIcon,
  SpeakerIcon,
  VolumeMuteIcon,
  WaveformIcon,
} from './Icons';

const toDb = (value: number) => 20 * Math.log10(Math.max(1e-4, value));
const toPct = (value: number) => Math.max(0, Math.min(100, ((toDb(value) + 60) * 100) / 60));

function Meter({ label, rms, peak, compact = false }: { label: string; rms: number; peak: number; compact?: boolean }) {
  const db = toDb(rms);
  const rmsWidth = `${String(toPct(rms))}%`;
  const peakLeft = `${String(toPct(peak))}%`;
  const display = rms === 0 ? '−∞' : rms < 0.001 ? '<−60' : String(Math.round(db));
  return (
    <div
      className={`meter-row${compact ? ' is-compact' : ''}`}
      title={`${label} level: RMS bar and peak marker (−60 to 0 dBFS)`}
    >
      <span className="meter-label">{label}</span>
      <div
        className="meter-track"
        role="meter"
        aria-label={label}
        aria-valuenow={Math.round(db)}
        aria-valuemin={-80}
        aria-valuemax={0}
      >
        <i style={{ width: rmsWidth }} />
        <b style={{ left: peakLeft }} />
      </div>
      {!compact && <output className="meter-value">{display} dB</output>}
    </div>
  );
}

function sliderStyle(value: number, min: number, max: number): CSSProperties {
  const pct = ((value - min) / (max - min)) * 100;
  return { ['--pct' as string]: `${String(Math.max(0, Math.min(100, pct)))}%` };
}

export function ControlDock({ hidden }: { hidden: boolean }) {
  const { source, status, settings, reading, error } = useSimulation();
  const openPopover = useUi((s) => s.openPopover);
  const mobileSheetOpen = useUi((s) => s.mobileSheetOpen);
  const dockRef = useRef<HTMLElement>(null);

  const live = source === 'microphone';
  const on = status === 'on';
  const starting = status === 'starting';
  const volumePct = Math.round(settings.volume * 100);
  const thresholdPct = Math.round(settings.threshold * 100);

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

  useEffect(() => {
    if (openPopover !== 'settings') return;
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        closePopovers();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [openPopover]);

  const showToast = Boolean(error) || starting || (live && on) || reading.limited;
  const statusText =
    error ||
    (starting
      ? live
        ? 'Requesting microphone access…'
        : 'Starting audio engine…'
      : live && on
        ? settings.monitor
          ? 'Live monitoring · Use headphones'
          : 'Live input · Monitoring muted'
        : '');

  const handlePower = () => {
    if (status === 'off') void start();
    else stop();
  };

  const renderAdvancedBody = () => (
    <div className="settings-body">
      <div className="setting-block">
        <div className="setting-row">
          <label htmlFor="led-threshold-slider" className="setting-label">
            LED threshold
          </label>
          <output className="setting-value">{thresholdPct}%</output>
        </div>
        <input
          id="led-threshold-slider"
          aria-label="LED threshold"
          type="range"
          min="1"
          max="50"
          className="glass-slider"
          style={sliderStyle(thresholdPct, 1, 50)}
          value={thresholdPct}
          onChange={(e) => {
            update({ threshold: e.target.valueAsNumber / 100 });
          }}
        />
        <p className="setting-hint">
          Sets the signal LED trigger on the KY-038 module. You can also click its blue trimmer screw.
        </p>
      </div>

      <div className="settings-divider" />

      <div className="setting-block">
        <div className="setting-row">
          <div className="setting-with-icon">
            <HeadphonesIcon size={15} />
            <span className="setting-label">Mic monitoring</span>
          </div>
          <button
            type="button"
            className={`toggle-pill${settings.monitor ? ' is-active' : ''}`}
            aria-pressed={settings.monitor}
            disabled={!live || !on}
            onClick={() => {
              update({ monitor: !settings.monitor });
            }}
          >
            {settings.monitor ? 'Mute monitor' : 'Monitor with headphones'}
          </button>
        </div>
        <p className="setting-hint">
          {live
            ? on
              ? settings.monitor
                ? 'Active. Keep volume low and wear headphones to prevent feedback.'
                : 'Muted by default for acoustic safety. Turn on only with headphones.'
              : 'Power on with Microphone selected to request access. Monitoring starts muted.'
            : 'Switch to Mic and power on to enable live monitoring controls.'}
        </p>
      </div>

      <div className="settings-divider" />

      <div className="setting-meta">
        <span>Nominal 6 V · Demo c_41 = 100 nF scenario</span>
        <span className={error ? 'text-danger' : ''}>
          {error ||
            (on
              ? live
                ? settings.monitor
                  ? 'Live monitoring'
                  : 'Mic active (muted)'
                : 'Demo · Synthetic signal'
              : starting
                ? 'Starting…'
                : 'Standby · Idle rendering')}
        </span>
      </div>
    </div>
  );

  return (
    <section
      ref={dockRef}
      aria-label="Circuit controls"
      className={`dock-anchor${hidden ? ' ui-hidden' : ''}`}
    >
      {showToast && (
        <div
          className={`status-toast glass-pill${error ? ' is-error' : ''}${reading.limited && !error ? ' is-limiting' : ''}`}
          role="status"
          aria-live="polite"
        >
          {statusText && <span className="status-text">{statusText}</span>}
          {reading.limited && <strong className="limit-badge">Limiting</strong>}
          {live && on && (
            <button
              type="button"
              className={`toast-action${settings.monitor ? ' is-active' : ''}`}
              onClick={() => {
                update({ monitor: !settings.monitor });
              }}
            >
              {settings.monitor ? 'Mute monitor' : 'Monitor'}
            </button>
          )}
        </div>
      )}

      {/* Desktop floating glass settings popover */}
      {openPopover === 'settings' && (
        <div
          className="settings-popover glass-popover"
          role="dialog"
          aria-label="Advanced settings"
          style={{ ['--origin' as string]: 'bottom right', ['--pop-y' as string]: '8px' }}
        >
          <div className="popover-head">
            <span className="popover-title">Audio Settings</span>
            <button
              type="button"
              className="glass-btn icon-close"
              aria-label="Close advanced settings"
              onClick={closePopovers}
            >
              <CloseIcon size={14} />
            </button>
          </div>
          {renderAdvancedBody()}
        </div>
      )}

      {/* Mobile expandable frosted bottom sheet */}
      {mobileSheetOpen && (
        <div
          className="mobile-sheet glass-popover"
          role="dialog"
          aria-label="Simulation controls"
          style={{ ['--origin' as string]: 'bottom center', ['--pop-y' as string]: '12px' }}
        >
          <div className="sheet-handle" aria-hidden="true" />
          <div className="popover-head">
            <span className="popover-title">Simulation Controls</span>
            <button
              type="button"
              className="glass-btn icon-close"
              aria-label="Close controls sheet"
              onClick={() => {
                setMobileSheetOpen(false);
              }}
            >
              <CloseIcon size={15} />
            </button>
          </div>

          <div className="sheet-sliders">
            <label className="dock-slider-group">
              <div className="dock-slider-head">
                <span className="dock-label">Gain</span>
                <output className="dock-value">
                  {settings.gainDb > 0 ? '+' : ''}
                  {settings.gainDb} dB
                </output>
              </div>
              <input
                type="range"
                aria-label="Gain"
                min="-18"
                max="12"
                className="glass-slider"
                style={sliderStyle(settings.gainDb, -18, 12)}
                value={settings.gainDb}
                onChange={(e) => {
                  update({ gainDb: e.target.valueAsNumber });
                }}
              />
            </label>

            <label className="dock-slider-group">
              <div className="dock-slider-head">
                <span className="dock-label-icon">
                  {volumePct === 0 ? <VolumeMuteIcon size={15} /> : <SpeakerIcon size={15} />}
                  <span className="dock-label">Volume</span>
                </span>
                <output className="dock-value">{volumePct}%</output>
              </div>
              <input
                type="range"
                aria-label="Volume"
                min="0"
                max="100"
                className="glass-slider"
                style={sliderStyle(volumePct, 0, 100)}
                value={volumePct}
                onChange={(e) => {
                  update({ volume: e.target.valueAsNumber / 100 });
                }}
              />
            </label>
          </div>

          <div className="sheet-meters">
            <Meter label="Input" rms={reading.inputRms} peak={reading.inputPeak} />
            <Meter label="Output" rms={reading.outputRms} peak={reading.outputPeak} />
          </div>

          <div className="settings-divider" />
          {renderAdvancedBody()}
        </div>
      )}

      {/* Primary Floating Dock */}
      <div className="control-dock glass-surface">
        <button
          type="button"
          className={`power-btn${on ? ' is-on' : ''}${starting ? ' is-starting' : ''}`}
          aria-pressed={on}
          aria-label={on ? 'Power off' : starting ? 'Cancel' : 'Power on'}
          title={on ? 'Power off' : starting ? 'Cancel startup' : 'Power on'}
          onClick={handlePower}
        >
          <PowerIcon size={19} />
        </button>

        <div className="segmented" role="group" aria-label="Audio source" data-active={live ? 'mic' : 'demo'}>
          <span className="segmented-thumb" aria-hidden="true" />
          <button
            type="button"
            className={`seg-btn${!live ? ' is-active' : ''}`}
            aria-pressed={!live}
            onClick={() => {
              if (live) selectSource('demo');
            }}
          >
            <WaveformIcon size={14} />
            <span>Demo</span>
          </button>
          <button
            type="button"
            className={`seg-btn${live ? ' is-active' : ''}`}
            aria-pressed={live}
            onClick={() => {
              if (!live) selectSource('microphone');
            }}
          >
            <MicIcon size={14} />
            <span>Mic</span>
          </button>
        </div>

        {/* Desktop inline sliders & meters */}
        <span className="glass-sep dock-desktop-only" aria-hidden="true" />

        <label className="dock-slider-group dock-desktop-only">
          <div className="dock-slider-head">
            <span className="dock-label">Gain</span>
            <output className="dock-value">
              {settings.gainDb > 0 ? '+' : ''}
              {settings.gainDb} dB
            </output>
          </div>
          <input
            type="range"
            aria-label="Gain"
            min="-18"
            max="12"
            className="glass-slider"
            style={sliderStyle(settings.gainDb, -18, 12)}
            value={settings.gainDb}
            onChange={(e) => {
              update({ gainDb: e.target.valueAsNumber });
            }}
          />
        </label>

        <label className="dock-slider-group dock-desktop-only">
          <div className="dock-slider-head">
            <span className="dock-label-icon">
              {volumePct === 0 ? <VolumeMuteIcon size={14} /> : <SpeakerIcon size={14} />}
              <span className="dock-label">Volume</span>
            </span>
            <output className="dock-value">{volumePct}%</output>
          </div>
          <input
            type="range"
            aria-label="Volume"
            min="0"
            max="100"
            className="glass-slider"
            style={sliderStyle(volumePct, 0, 100)}
            value={volumePct}
            onChange={(e) => {
              update({ volume: e.target.valueAsNumber / 100 });
            }}
          />
        </label>

        <span className="glass-sep dock-desktop-only" aria-hidden="true" />

        <div className="dock-meters dock-desktop-only">
          <Meter label="In" rms={reading.inputRms} peak={reading.inputPeak} compact />
          <Meter label="Out" rms={reading.outputRms} peak={reading.outputPeak} compact />
        </div>

        <button
          type="button"
          className="glass-btn dock-settings-btn dock-desktop-only has-tooltip tooltip-top"
          aria-label="Advanced settings"
          aria-expanded={openPopover === 'settings'}
          data-tooltip="Settings"
          onClick={() => {
            togglePopover('settings');
          }}
        >
          <SlidersIcon size={17} />
        </button>

        {/* Mobile compact meters + expand trigger */}
        <div className="dock-mobile-meters" aria-hidden="true">
          <Meter label="I" rms={reading.inputRms} peak={reading.inputPeak} compact />
          <Meter label="O" rms={reading.outputRms} peak={reading.outputPeak} compact />
        </div>

        <button
          type="button"
          className="glass-btn dock-expand-btn"
          aria-label={mobileSheetOpen ? 'Collapse controls' : 'Expand controls'}
          aria-expanded={mobileSheetOpen}
          onClick={() => {
            setMobileSheetOpen(!mobileSheetOpen);
          }}
        >
          {mobileSheetOpen ? <ChevronDownIcon size={18} /> : <ChevronUpIcon size={18} />}
        </button>
      </div>
    </section>
  );
}
