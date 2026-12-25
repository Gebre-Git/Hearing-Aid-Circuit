import { useEffect } from 'react';
import { ControlDock } from './components/ControlDock';
import { IdentityBadge } from './components/IdentityBadge';
import { InspectorPanel } from './components/InspectorPanel';
import { PresentationHud } from './components/PresentationHud';
import { TopToolbar } from './components/TopToolbar';
import { CircuitCanvas } from './scene/CircuitCanvas';
import { closePopovers, selectComponent, setMobileSheetOpen, setPresentationMode, useUi } from './store/ui';

export function App() {
  const presentationMode = useUi((s) => s.presentationMode);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const state = useUi.getState();
      if (state.presentationMode) {
        setPresentationMode(false);
      } else if (state.openPopover !== 'none') {
        closePopovers();
      } else if (state.mobileSheetOpen) {
        setMobileSheetOpen(false);
      } else if (state.selectedComponentId) {
        selectComponent(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <main className="app-viewport">
      <div className="canvas-layer">
        <CircuitCanvas />
      </div>

      <IdentityBadge hidden={presentationMode} />
      <TopToolbar hidden={presentationMode} />
      <InspectorPanel hidden={presentationMode} />
      <ControlDock hidden={presentationMode} />
      <PresentationHud active={presentationMode} />
    </main>
  );
}
