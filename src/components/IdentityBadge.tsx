import { WaveformIcon } from './Icons';

export function IdentityBadge({ hidden }: { hidden: boolean }) {
  return (
    <header className={`identity-badge glass-pill${hidden ? ' ui-hidden' : ''}`} aria-label="Project identity">
      <span className="identity-mark" aria-hidden="true">
        <WaveformIcon size={16} />
      </span>
      <div className="identity-copy">
        <h1 className="identity-title">Hearing Aid Circuit</h1>
        <p className="identity-subtitle">Interactive Simulation</p>
      </div>
    </header>
  );
}
