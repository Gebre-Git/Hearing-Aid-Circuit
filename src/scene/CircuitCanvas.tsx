import { Electronics } from '../models/Electronics';
import { type ComponentRef, useLayoutEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { Breadboard } from '../models/Breadboard';
import { StudioShadow } from './StudioShadow';
import { CAMERA_FOV, CAMERA_MIN_DISTANCE, framingFit, resizeDistance } from './cameraFraming';

// Include the upright development sample without changing production framing.
const dev = import.meta.env.DEV;
const target = new Vector3(dev ? -11 : 0, dev ? 6 : 0, 0);
const fov = CAMERA_FOV;
const minDistance = CAMERA_MIN_DISTANCE;
const maxDistance = dev ? 1450 : 650;

function StudioCamera() {
  const { camera, size } = useThree();
  const previous = useRef(0);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  useLayoutEffect(() => {
    // Minimum visible spans in mm, allowing for foreshortening and the near corner.
    const fit = framingFit(size.width, size.height, dev);
    const focus = controls.current?.target ?? target;
    const offset = camera.position.clone().sub(focus);
    const distance = resizeDistance(offset.length(), fit, previous.current, maxDistance);
    camera.position.copy(offset.setLength(distance)).add(focus);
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
      camera={{ position: [41, 135, 125], fov, near: 0.15, far: dev ? 1800 : 1200 }}>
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
