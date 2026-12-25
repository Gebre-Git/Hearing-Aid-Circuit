import { Electronics } from '../models/Electronics';
import { type ComponentRef, useLayoutEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { Breadboard } from '../models/Breadboard';
import { StudioShadow } from './StudioShadow';
import {
  ASSEMBLY_TARGET,
  CAMERA_FOV,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  framingFit,
  resizeDistance,
} from './cameraFraming';

const target = new Vector3(ASSEMBLY_TARGET.x, ASSEMBLY_TARGET.y, ASSEMBLY_TARGET.z);

function StudioCamera() {
  const { camera, size, invalidate } = useThree();
  const previous = useRef(0);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  useLayoutEffect(() => {
    const fit = framingFit(size.width, size.height);
    const focus = controls.current?.target ?? target;
    const offset = camera.position.clone().sub(focus);
    const distance = resizeDistance(offset.length(), fit, previous.current);
    camera.position.copy(offset.setLength(distance)).add(focus);
    camera.lookAt(focus);
    previous.current = fit;
    invalidate();
  }, [camera, invalidate, size.width, size.height]);

  return (
    <OrbitControls ref={controls} makeDefault target={target} enableDamping dampingFactor={0.1}
      minDistance={CAMERA_MIN_DISTANCE} maxDistance={CAMERA_MAX_DISTANCE} zoomToCursor />
  );
}

export function CircuitCanvas() {
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: true }}
      style={{ background: 'radial-gradient(ellipse at 42% 34%, #f3f4f5, #c3c9cf)' }}
      camera={{ position: [41, 135, 125], fov: CAMERA_FOV, near: 0.15, far: 1600 }}>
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
