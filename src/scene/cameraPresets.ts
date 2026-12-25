import { Matrix4, Vector3 } from 'three';
import { buildPhysicalPlacement } from '../utils/physicalPlacement';
import type { CameraPresetId } from '../store/ui';
import { ASSEMBLY_TARGET, CAMERA_FOV, CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE, framingFit } from './cameraFraming';
import { diaphragm } from '../models/external/spec';

export interface CameraPose {
  position: Vector3;
  target: Vector3;
}

export interface CameraPresetMeta {
  id: CameraPresetId;
  label: string;
  shortLabel: string;
}

export const CAMERA_PRESETS: readonly CameraPresetMeta[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
  { id: 'top', label: 'Top view', shortLabel: 'Top' },
  { id: 'microphone', label: 'Microphone', shortLabel: 'Mic' },
  { id: 'amplifier', label: 'Amplifier', shortLabel: 'Amp' },
  { id: 'speaker', label: 'Speaker', shortLabel: 'Speaker' },
  { id: 'battery', label: 'Battery', shortLabel: 'Battery' },
];

const clampDistance = (d: number) => Math.min(CAMERA_MAX_DISTANCE, Math.max(CAMERA_MIN_DISTANCE, d));

function averageAnchor(componentId: string): Vector3 {
  const plan = buildPhysicalPlacement();
  const placement = plan.components.find((p) => p.id === componentId);
  if (!placement || placement.endpoints.length === 0) return new Vector3(0, 9.5, 0);
  const sum = new Vector3();
  let count = 0;
  for (const endpoint of placement.endpoints) {
    const pt = endpoint.anchor ?? endpoint.spliceAnchor;
    if (pt) {
      sum.add(new Vector3(pt.x, pt.y, pt.z));
      count++;
    }
  }
  return count > 0 ? sum.multiplyScalar(1 / count) : new Vector3(0, 9.5, 0);
}

function poseOrigin(componentId: string): Vector3 {
  const plan = buildPhysicalPlacement();
  const pose = plan.components.find((p) => p.id === componentId)?.pose ?? new Matrix4();
  return new Vector3(0, 0, 0).applyMatrix4(pose);
}

function computeOverviewTarget(width: number, height: number): Vector3 {
  // Subtle Z shift lifts the assembly gently above the floating bottom dock
  // while keeping the complete breadboard, battery, speaker and KY-038 visible.
  const shiftZ = height > 0 && width / height < 0.85 ? 8 : 6;
  return new Vector3(ASSEMBLY_TARGET.x, ASSEMBLY_TARGET.y, ASSEMBLY_TARGET.z + shiftZ);
}

/**
 * Returns framing distance with comfortable visual margin around floating overlays.
 */
export function overviewFitDistance(width: number, height: number): number {
  const safeWidth = Math.max(240, width);
  const safeHeight = Math.max(240, height);
  const aspect = safeWidth / safeHeight;
  const dockFactor = aspect < 0.8 ? 1.18 : safeHeight < 820 ? 1.12 : 1.08;
  return clampDistance(framingFit(safeWidth, safeHeight) * dockFactor);
}

/** Direction vector matching the original studio hero camera [41, 135, 125] -> [-8, 10, 0]. */
const OVERVIEW_DIRECTION = new Vector3(41 - ASSEMBLY_TARGET.x, 135 - ASSEMBLY_TARGET.y, 125 - ASSEMBLY_TARGET.z).normalize();

/**
 * Computes a physically grounded camera pose from actual component positions and poses.
 */
export function getCameraPresetPose(preset: CameraPresetId, width: number, height: number): CameraPose {
  const aspect = Math.max(0.45, width / Math.max(1, height));
  const fovScale = 1 / Math.tan((CAMERA_FOV * Math.PI) / 360);
  const narrowBoost = aspect < 0.85 ? Math.min(1.55, 0.92 / aspect) : 1;

  switch (preset) {
    case 'overview': {
      const target = computeOverviewTarget(width, height);
      const distance = overviewFitDistance(width, height);
      return {
        target,
        position: target.clone().addScaledVector(OVERVIEW_DIRECTION, distance),
      };
    }
    case 'top': {
      const target = new Vector3(ASSEMBLY_TARGET.x, 10, 4);
      const span = Math.max(255 / aspect, 118);
      const distance = clampDistance((span / 2) * fovScale * 1.08);
      return {
        target,
        position: target.clone().add(new Vector3(0, distance, 18)),
      };
    }
    case 'microphone': {
      const kyOrigin = poseOrigin('c_20');
      const target = kyOrigin.clone().add(new Vector3(0, 14.5, 0.5));
      const distance = clampDistance(90 * narrowBoost);
      const dir = new Vector3(0.42, 0.34, 0.84).normalize();
      return {
        target,
        position: target.clone().addScaledVector(dir, distance),
      };
    }
    case 'amplifier': {
      const lm = averageAnchor('c_2');
      const op = averageAnchor('c_3');
      const target = lm.clone().lerp(op, 0.48).add(new Vector3(0, 3.5, 1.5));
      const distance = clampDistance(98 * narrowBoost);
      const dir = new Vector3(0.18, 0.68, 0.71).normalize();
      return {
        target,
        position: target.clone().addScaledVector(dir, distance),
      };
    }
    case 'speaker': {
      const spk = poseOrigin('c_65');
      const target = spk.clone().add(new Vector3(0, diaphragm.restY * 0.72, 0));
      const distance = clampDistance(94 * narrowBoost);
      const dir = new Vector3(-0.32, 0.66, 0.68).normalize();
      return {
        target,
        position: target.clone().addScaledVector(dir, distance),
      };
    }
    case 'battery': {
      const bat = poseOrigin('c_70');
      const target = bat.clone().add(new Vector3(0, 8.5, 0));
      const distance = clampDistance(122 * narrowBoost);
      const dir = new Vector3(0.28, 0.74, 0.61).normalize();
      return {
        target,
        position: target.clone().addScaledVector(dir, distance),
      };
    }
  }
}

/** Smooth cubic ease-out for camera preset transitions. */
export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}
