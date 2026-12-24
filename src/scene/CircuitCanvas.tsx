import { useLayoutEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3, MathUtils } from 'three';
import { BREADBOARD_SPEC as board } from '../data/breadboardSpec';
import { Breadboard } from '../models/Breadboard';
import { StudioShadow } from './StudioShadow';

const target = new Vector3(0, board.topY / 2, 0);
const fov = 30;
const minDistance = 14;
const maxDistance = 650;

function StudioCamera() {
  const { camera, size } = useThree();
  const previous = useRef(0);
  const controls = useThree(state => state.controls);
  useLayoutEffect(() => {
    const aspect = size.width / size.height;
    const fit = Math.max(124 / aspect, 97) / (2 * Math.tan(MathUtils.degToRad(fov / 2)));
    const focus = controls && 'target' in controls && controls.target instanceof Vector3
      ? controls.target : target;
    const offset = camera.position.clone().sub(focus);
    const distance = previous.current ? offset.length() * fit / previous.current : fit;
    camera.position.copy(offset.setLength(MathUtils.clamp(distance, minDistance, maxDistance))).add(focus);
    camera.lookAt(focus);
    previous.current = fit;
  }, [camera, controls, size.width, size.height]);

  return (
    <OrbitControls makeDefault target={target} enableDamping dampingFactor={0.1}
      minDistance={minDistance} maxDistance={maxDistance} zoomToCursor />
  );
}

export function CircuitCanvas() {
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} gl={{ antialias: true }}
      style={{ background: 'radial-gradient(ellipse at 42% 34%, #f3f4f5, #c3c9cf)' }}
      camera={{ position: [54, 144, 115], fov, near: 0.15, far: 1200 }}>
      <StudioCamera />
      <hemisphereLight args={['#fffdf9', '#c6cbd2', 1.42]} />
      <directionalLight position={[-65, 95, -48]} intensity={2.05} />
      <directionalLight position={[78, 42, 60]} color="#e3efff" intensity={0.68} />
      <StudioShadow />
      <Breadboard />
    </Canvas>
  );
}
