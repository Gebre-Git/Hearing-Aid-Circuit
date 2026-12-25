import { getComponentInfo } from '../data/componentInfo';
import { requestCameraPreset, selectComponent, useUi } from '../store/ui';
import { CloseIcon, FocusIcon } from './Icons';

export function InspectorPanel({ hidden }: { hidden: boolean }) {
  const selectedId = useUi((s) => s.selectedComponentId);
  const info = selectedId ? getComponentInfo(selectedId) : undefined;

  if (!info || hidden) return null;

  const isMissing = info.valueStatus === 'missing';

  return (
    <aside
      className="inspector-card glass-popover"
      aria-label="Component inspection"
      style={{ ['--origin' as string]: 'top left', ['--pop-y' as string]: '-6px' }}
    >
      <div className="inspector-head">
        <div className="inspector-title-group">
          <div className="inspector-meta-row">
            <span className="inspector-id">{info.id}</span>
            <span className="inspector-category">{info.category}</span>
          </div>
          <h2 className="inspector-name">{info.name}</h2>
        </div>
        <button
          type="button"
          className="glass-btn icon-close"
          aria-label="Close component inspector"
          onClick={() => {
            selectComponent(null);
          }}
        >
          <CloseIcon size={14} />
        </button>
      </div>

      <div className="inspector-value-row">
        <span className="inspector-label">Value</span>
        <span className={`inspector-value${isMissing ? ' is-missing' : ''}`}>{info.value}</span>
      </div>

      <p className="inspector-role">{info.role}</p>

      {info.pinsSummary && (
        <div className="inspector-pins">
          <span className="inspector-label">Mounted pins</span>
          <span className="inspector-pins-text">{info.pinsSummary}</span>
        </div>
      )}

      {info.focusPreset && (
        <button
          type="button"
          className="inspector-focus-btn"
          onClick={() => {
            if (info.focusPreset) requestCameraPreset(info.focusPreset);
          }}
        >
          <FocusIcon size={14} />
          <span>Focus camera</span>
        </button>
      )}
    </aside>
  );
}
