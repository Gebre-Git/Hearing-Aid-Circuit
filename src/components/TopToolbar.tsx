import { useEffect, useRef } from 'react';
import { COMPONENT_COUNT, WIRE_COUNT } from '../data/componentInfo';
import { CAMERA_PRESETS } from '../scene/cameraPresets';
import {
  closePopovers,
  requestCameraPreset,
  setIsFullscreen,
  setPresentationMode,
  togglePopover,
  useUi,
} from '../store/ui';
import {
  CameraIcon,
  CloseIcon,
  ExitFullscreenIcon,
  FullscreenIcon,
  InfoIcon,
  PresentIcon,
  ResetIcon,
} from './Icons';

export function TopToolbar({ hidden }: { hidden: boolean }) {
  const openPopover = useUi((s) => s.openPopover);
  const activePreset = useUi((s) => s.activePreset);
  const isFullscreen = useUi((s) => s.isFullscreen);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    if (openPopover !== 'presets' && openPopover !== 'info') return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        closePopovers();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [openPopover]);

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy or sandbox.
    }
  };

  return (
    <div ref={rootRef} className={`top-toolbar-wrap${hidden ? ' ui-hidden' : ''}`}>
      <nav className="top-toolbar glass-pill" aria-label="Scene tools">
        <button
          type="button"
          className="glass-btn toolbar-btn has-tooltip"
          aria-label="Camera presets"
          aria-expanded={openPopover === 'presets'}
          aria-haspopup="menu"
          data-tooltip="Camera"
          onClick={() => {
            togglePopover('presets');
          }}
        >
          <CameraIcon size={17} />
        </button>

        <button
          type="button"
          className="glass-btn toolbar-btn has-tooltip"
          aria-label="Reset camera"
          data-tooltip="Reset view"
          onClick={() => {
            requestCameraPreset('overview');
          }}
        >
          <ResetIcon size={17} />
        </button>

        <span className="toolbar-divider" aria-hidden="true" />

        <button
          type="button"
          className="glass-btn toolbar-btn has-tooltip"
          aria-label="Circuit information"
          aria-expanded={openPopover === 'info'}
          data-tooltip="Circuit info"
          onClick={() => {
            togglePopover('info');
          }}
        >
          <InfoIcon size={17} />
        </button>

        <button
          type="button"
          className="glass-btn toolbar-btn has-tooltip"
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          aria-pressed={isFullscreen}
          data-tooltip={isFullscreen ? 'Exit full screen' : 'Full screen'}
          onClick={() => {
            void handleFullscreen();
          }}
        >
          {isFullscreen ? <ExitFullscreenIcon size={17} /> : <FullscreenIcon size={17} />}
        </button>

        <button
          type="button"
          className="glass-btn toolbar-btn has-tooltip"
          aria-label="Presentation mode"
          data-tooltip="Present"
          onClick={() => {
            setPresentationMode(true);
          }}
        >
          <PresentIcon size={17} />
        </button>
      </nav>

      {openPopover === 'presets' && (
        <div
          className="toolbar-popover glass-popover"
          role="menu"
          aria-label="Camera presets"
          style={{ ['--origin' as string]: 'top right', ['--pop-y' as string]: '-6px' }}
        >
          <div className="popover-head">
            <span className="popover-title">Camera Views</span>
            <button
              type="button"
              className="glass-btn icon-close"
              aria-label="Close camera presets"
              onClick={closePopovers}
            >
              <CloseIcon size={14} />
            </button>
          </div>
          <div className="preset-grid">
            {CAMERA_PRESETS.map((preset) => {
              const selected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  className={`preset-chip${selected ? ' is-active' : ''}`}
                  onClick={() => {
                    requestCameraPreset(preset.id);
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {openPopover === 'info' && (
        <div
          className="toolbar-popover info-popover glass-popover"
          role="dialog"
          aria-label="Circuit information"
          style={{ ['--origin' as string]: 'top right', ['--pop-y' as string]: '-6px' }}
        >
          <div className="popover-head">
            <span className="popover-title">Circuit Overview</span>
            <button
              type="button"
              className="glass-btn icon-close"
              aria-label="Close circuit information"
              onClick={closePopovers}
            >
              <CloseIcon size={14} />
            </button>
          </div>
          <dl className="info-stats">
            <div>
              <dt>Parts</dt>
              <dd>{COMPONENT_COUNT}</dd>
            </div>
            <div>
              <dt>Wires</dt>
              <dd>{WIRE_COUNT}</dd>
            </div>
            <div>
              <dt>Supply</dt>
              <dd>6 V nom.</dd>
            </div>
          </dl>
          <p className="info-copy">
            KY-038 microphone feeds a two-stage dual op-amp (unknown model) and an LM386 amplifier
            driving the external speaker through parallel 100 µF capacitors.
          </p>
          <div className="info-note">
            <strong>Unconfirmed specs:</strong> c_41 and c_60 capacitance are absent in source data;
            speaker impedance is unspecified. The audio demo assumes a 100 nF c_41 and 8 Ω load.
          </div>
          <p className="info-hint">Click any component to inspect. Click the KY-038 screw to adjust LED threshold.</p>
        </div>
      )}
    </div>
  );
}
