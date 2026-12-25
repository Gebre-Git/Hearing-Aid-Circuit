import { Controls } from './components/Controls';
import { CircuitCanvas } from './scene/CircuitCanvas';

export function App() {
  return (
    <main className="shell">
      <div className="scene"><CircuitCanvas /></div>
      <Controls />
    </main>
  );
}
