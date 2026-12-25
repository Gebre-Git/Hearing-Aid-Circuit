import { Electronics } from '../models/Electronics';
import { type ComponentRef, useEffect, useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Vector3 } from 'three';
import { Breadboard } from '../models/Breadboard';
import { StudioShadow } from './StudioShadow';
import { SelectionHighlight } from './SelectionHighlight';
import {
  ASSEMBLY_TARGET,
  CAMERA_FOV,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  resizeDistance,
} from './cameraFraming';
import { easeOutCubic, getCameraPresetPose, overviewFitDistance } from './cameraPresets';
import { clearActivePreset, selectComponent, useUi } from '../store/ui';

const target = new Vector3(ASSEMBLY_TARGET.x, ASSEMBLY_TARGET.y, ASSEMBLY_TARGET.z + 6);

interface Transition {
  startTime: number;
  duration: number;
  fromPos: Vector3;
  toPos: Vector3;
  fromTarget: Vector3;
  toTarget: Vector3;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function StudioCamera() {
  const { camera, size, invalidate } = useThree();
  const previousFit = useRef(0);
  const initialized = useRef(false);
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const transition = useRef<Transition | null>(null);
  const cameraRequest = useUi((s) => s.cameraRequest);

  useLayoutEffect(() => {
    const fit = overviewFitDistance(size.width, size.height);
    if (!initialized.current) {
      const initial = getCameraPresetPose('overview', size.width, size.height);
      camera.position.copy(initial.position);
      camera.lookAt(initial.target);
      if (controls.current) {
        controls.current.target.copy(initial.target);
        controls.current.update();
      }
      previousFit.current = fit;
      initialized.current = true;
      invalidate();
      return;
    }
    const focus = controls.current?.target ?? target;
    const offset = camera.position.clone().sub(focus);
    const distance = resizeDistance(offset.length(), fit, previousFit.current);
    camera.position.copy(offset.setLength(distance)).add(focus);
    camera.lookAt(focus);
    previousFit.current = fit;
    invalidate();
  }, [camera, invalidate, size.width, size.height]);

  useEffect(() => {
    if (!cameraRequest) return;
    const goal = getCameraPresetPose(cameraRequest.preset, size.width, size.height);
    const currentTarget = controls.current?.target.clone() ?? target.clone();
    if (prefersReducedMotion()) {
      transition.current = null;
      camera.position.copy(goal.position);
      if (controls.current) {
        controls.current.target.copy(goal.target);
        controls.current.update();
      }
      camera.lookAt(goal.target);
      invalidate();
      return;
    }
    transition.current = {
      startTime: performance.now(),
      duration: 620,
      fromPos: camera.position.clone(),
      toPos: goal.position.clone(),
      fromTarget: currentTarget,
      toTarget: goal.target.clone(),
    };
    invalidate();
  }, [camera, cameraRequest, invalidate, size.width, size.height]);

  useEffect(() => {
    const ctrl = controls.current;
    if (!ctrl) return;
    const onStart = () => {
      if (transition.current) transition.current = null;
      clearActivePreset();
    };
    ctrl.addEventListener('start', onStart);
    return () => {
      ctrl.removeEventListener('start', onStart);
    };
  }, []);

  useFrame(() => {
    const active = transition.current;
    if (!active) return;
    const elapsed = performance.now() - active.startTime;
    const t = Math.min(1, elapsed / active.duration);
    const k = easeOutCubic(t);
    camera.position.lerpVectors(active.fromPos, active.toPos, k);
    if (controls.current) {
      controls.current.target.lerpVectors(active.fromTarget, active.toTarget, k);
      controls.current.update();
    } else {
      camera.lookAt(active.fromTarget.clone().lerp(active.toTarget, k));
    }
    if (t >= 1) {
      transition.current = null;
    } else {
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={target}
      enableDamping
      dampingFactor={0.1}
      minDistance={CAMERA_MIN_DISTANCE}
      maxDistance={CAMERA_MAX_DISTANCE}
      zoomToCursor
    />
  );
}

export function CircuitCanvas() {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      gl={{ antialias: true }}
      style={{ background: 'radial-gradient(ellipse at 42% 34%, #f3f4f5, #c3c9cf)' }}
      camera={{ position: [41, 135, 125], fov: CAMERA_FOV, near: 0.15, far: 1600 }}
      onPointerMissed={() => {
        selectComponent(null);
      }}
    >
      <StudioCamera />
      <hemisphereLight args={['#fffdf9', '#c6cbd2', 1.04]} />
      <directionalLight position={[-60, 95, -25]} intensity={1.45} />
      <directionalLight position={[20, 30, 88]} color="#e3efff" intensity={0.56} />
      <pointLight position={[-68, 83, -32]} intensity={15900} />
      <StudioShadow />
      <Breadboard />
      <Electronics />
      <SelectionHighlight />
    </Canvas>
  );
}
