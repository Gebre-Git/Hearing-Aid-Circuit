import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

/** World units are millimeters (mm). No component models are mounted yet. */
export function CircuitCanvas() {
  return (
    <Canvas camera={{ position: [120, 140, 200], fov: 45, near: 0.1, far: 2000 }}>
      <color attach="background" args={['#0f172a']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[100, 200, 150]} intensity={1.2} />
      <gridHelper args={[200, 20, '#334155', '#1e293b']} />
      <OrbitControls makeDefault target={[0, 0, 0]} />
    </Canvas>
  );
}
