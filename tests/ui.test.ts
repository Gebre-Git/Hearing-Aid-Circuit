import { Ray, Vector3 } from 'three';
import { beforeEach, expect, it } from 'vitest';
import { circuitData } from '../src/data/circuitData';
import { getComponentInfo, listInspectableComponents } from '../src/data/componentInfo';
import { CAMERA_MAX_DISTANCE, CAMERA_MIN_DISTANCE } from '../src/scene/cameraFraming';
import { CAMERA_PRESETS, easeOutCubic, getCameraPresetPose } from '../src/scene/cameraPresets';
import { getPickVolume, pickOnBoardComponent } from '../src/scene/picking';
import {
  clearActivePreset,
  closePopovers,
  requestCameraPreset,
  selectComponent,
  setMobileSheetOpen,
  setPresentationMode,
  togglePopover,
  useUi,
} from '../src/store/ui';

beforeEach(() => {
  useUi.setState({
    selectedComponentId: null,
    activePreset: 'overview',
    cameraRequest: null,
    presentationMode: false,
    openPopover: 'none',
    mobileSheetOpen: false,
    isFullscreen: false,
  });
});

it('provides inspection metadata for every circuit component without fabricating missing specs', () => {
  const all = listInspectableComponents();
  expect(all).toHaveLength(circuitData.c.length);
  for (const component of circuitData.c) {
    expect(getComponentInfo(component.id)?.name.length).toBeGreaterThan(0);
  }
  expect(getComponentInfo('c_41')?.value).toBe('Unspecified');
  expect(getComponentInfo('c_41')?.valueStatus).toBe('missing');
  expect(getComponentInfo('c_60')?.value).toBe('Unspecified');
  expect(getComponentInfo('c_60')?.valueStatus).toBe('missing');
  expect(getComponentInfo('c_3')?.value).toMatch(/unconfirmed/i);
  expect(getComponentInfo('c_65')?.value).toMatch(/unspecified/i);
  expect(getComponentInfo('c_70')?.value).toMatch(/6 V nominal/);
  expect(getComponentInfo('c_45')?.value).toBe('10 nF');
  expect(getComponentInfo('c_30')?.value).toBe('47 kΩ');
});

it('computes finite, bounded camera poses for all six presets across desktop and mobile', () => {
  const viewports = [
    [1920, 1080],
    [1366, 768],
    [390, 844],
  ] as const;

  for (const [w, h] of viewports) {
    for (const preset of CAMERA_PRESETS) {
      const pose = getCameraPresetPose(preset.id, w, h);
      const distance = pose.position.distanceTo(pose.target);
      expect(Number.isFinite(distance), `${preset.id} ${String(w)}x${String(h)}`).toBe(true);
      expect(distance).toBeGreaterThanOrEqual(CAMERA_MIN_DISTANCE);
      expect(distance).toBeLessThanOrEqual(CAMERA_MAX_DISTANCE);
    }
  }
  expect(easeOutCubic(0)).toBe(0);
  expect(easeOutCubic(1)).toBe(1);
  expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
});

it('picks on-board ICs, resistors, and capacitors accurately via raycasting', () => {
  // Top-down rays hit exposed top components; c_49 physically spans above c_3 and c_30.
  for (const id of ['c_2', 'c_49', 'c_64', 'c_45']) {
    const vol = getPickVolume(id);
    expect(vol, id).toBeDefined();
    if (!vol) continue;
    const origin = vol.center.clone().add(new Vector3(0, 60, 0));
    const ray = new Ray(origin, new Vector3(0, -1, 0));
    expect(pickOnBoardComponent(ray)).toBe(id);
  }
  const opAmp = getPickVolume('c_3');
  expect(opAmp).toBeDefined();
  if (opAmp) {
    const exposedRight = new Vector3(opAmp.box.max.x - 1.2, 60, opAmp.center.z);
    expect(pickOnBoardComponent(new Ray(exposedRight, new Vector3(0, -1, 0)))).toBe('c_3');
  }
  const r30 = getPickVolume('c_30');
  expect(r30).toBeDefined();
  if (r30) {
    // Ray from front (+Z) toward -Z hits c_30 cleanly at J25/G26.
    const frontOrigin = new Vector3(r30.center.x, r30.center.y, r30.box.max.z + 12);
    expect(pickOnBoardComponent(new Ray(frontOrigin, new Vector3(0, 0, -1)))).toBe('c_30');
  }
  const miss = new Ray(new Vector3(0, 100, 120), new Vector3(0, -1, 0));
  expect(pickOnBoardComponent(miss)).toBeNull();
});

it('coordinates popovers, selection, camera requests, and presentation mode safely', () => {
  togglePopover('settings');
  expect(useUi.getState().openPopover).toBe('settings');

  selectComponent('c_20');
  expect(useUi.getState().selectedComponentId).toBe('c_20');
  expect(useUi.getState().openPopover).toBe('none');

  setMobileSheetOpen(true);
  expect(useUi.getState().mobileSheetOpen).toBe(true);
  expect(useUi.getState().selectedComponentId).toBeNull();

  requestCameraPreset('microphone');
  expect(useUi.getState().activePreset).toBe('microphone');
  expect(useUi.getState().cameraRequest?.preset).toBe('microphone');

  clearActivePreset();
  expect(useUi.getState().activePreset).toBeNull();

  togglePopover('info');
  setPresentationMode(true);
  expect(useUi.getState().presentationMode).toBe(true);
  expect(useUi.getState().openPopover).toBe('none');
  expect(useUi.getState().mobileSheetOpen).toBe(false);

  closePopovers();
  setPresentationMode(false);
  expect(useUi.getState().presentationMode).toBe(false);
});
