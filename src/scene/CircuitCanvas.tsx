import { Electronics } from '../models/Electronics';
import { type ComponentRef, useLayoutEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3, MathUtils } from 'three';
import { Breadboard } from '../models/Breadboard';
import { StudioShadow } from './StudioShadow';

// Include the upright development sample without changing production framing.
const target = new Vector3(import.meta.env.DEV ? -11 : 0, import.meta.env.DEV ? 6 : 0, 0);
const fov = 30;
const minDistance = 20;
const maxDistance = import.meta.env.DEV ? 1450 : 650;

function StudioCamera() {
  const { camera, size } = useThree();
  const previous = useRef(0);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    // Minimum visible spans in mm, allowing for foreshortening and the near corner.
    const fit = Math.max((import.meta.env.DEV ? 252 : 128) / aspect, import.meta.env.DEV ? 118 : 81) / (2 * Math.tan(MathUtils.degToRad(fov / 2)));
    const focus = controls.current?.target ?? target;
    const offset = camera.position.clone().sub(focus);
    const distance = previous.current ? offset.length() * fit / previous.current : fit;
    camera.position.copy(offset.setLength(MathUtils.clamp(distance, minDistance, maxDistance))).add(focus);
    camera.lookAt(focus);
    previous.current = fit;
  }, [camera, size.width, size.height]);

  return (
    <OrbitControls ref={controls} makeDefault target={target} enableDamping dampingFactor={0.1}
      minDistance={minDistance} maxDistance={maxDistance} zoomToCursor />
  );
}

export function CircuitCanvas() {
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: true }}
      style={{ background: 'radial-gradient(ellipse at 42% 34%, #f3f4f5, #c3c9cf)' }}
      camera={{ position: [41, 135, 125], fov, near: 0.15, far: import.meta.env.DEV ? 1800 : 1200 }}>
      <StudioCamera />
      <hemisphereLight args={['#fffdf9', '#c6cbd2', 1.04]} />
      <directionalLight position={[-60, 95, -25]} intensity={1.45} />
      <directionalLight position={[20, 30, 88]} color="#e3efff" intensity={0.56} />
      <pointLight position={[-68, 83, -32]} intensity={15900} />
      <StudioShadow />
      <Breadboard />
      <Electronics />
    </Canvas>
  );
}
