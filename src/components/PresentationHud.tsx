import { stop, update, useSimulation } from '../store/simulation';
import { setPresentationMode } from '../store/ui';
import { CloseIcon, PowerIcon } from './Icons';

export function PresentationHud({ active }: { active: boolean }) {
  const status = useSimulation((s) => s.status);
  const source = useSimulation((s) => s.source);
  const monitor = useSimulation((s) => s.settings.monitor);

  const audioActive = status !== 'off';
  const monitoring = source === 'microphone' && status === 'on' && monitor;

  return (
    <div
      className={`presentation-hud glass-pill${active ? ' is-visible' : ''}`}
      aria-hidden={!active}
    >
      {monitoring && (
        <button
          type="button"
          className="pres-btn pres-mute"
          tabIndex={active ? 0 : -1}
          onClick={() => {
            update({ monitor: false });
          }}
        >
          Mute monitor
        </button>
      )}
      {audioActive && (
        <button
          type="button"
          className="pres-btn pres-stop"
          tabIndex={active ? 0 : -1}
          aria-label="Power off audio"
          onClick={() => {
            stop();
          }}
        >
          <PowerIcon size={14} />
          <span>{status === 'starting' ? 'Cancel' : 'Power off'}</span>
        </button>
      )}
      <button
        type="button"
        className="pres-btn pres-exit"
        tabIndex={active ? 0 : -1}
        aria-label="Exit presentation mode"
        onClick={() => {
          setPresentationMode(false);
        }}
      >
        <CloseIcon size={14} />
        <span>Exit presentation</span>
        <kbd>Esc</kbd>
      </button>
    </div>
  );
}
