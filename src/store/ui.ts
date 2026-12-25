import { create } from 'zustand';

export type CameraPresetId = 'overview' | 'top' | 'microphone' | 'amplifier' | 'speaker' | 'battery';
export type PopoverId = 'none' | 'presets' | 'info' | 'settings';

interface CameraRequest {
  seq: number;
  preset: CameraPresetId;
}

interface UiState {
  selectedComponentId: string | null;
  activePreset: CameraPresetId | null;
  cameraRequest: CameraRequest | null;
  presentationMode: boolean;
  openPopover: PopoverId;
  mobileSheetOpen: boolean;
  isFullscreen: boolean;
}

export const useUi = create<UiState>(() => ({
  selectedComponentId: null,
  activePreset: 'overview',
  cameraRequest: null,
  presentationMode: false,
  openPopover: 'none',
  mobileSheetOpen: false,
  isFullscreen: false,
}));

let requestSeq = 0;

export function requestCameraPreset(preset: CameraPresetId) {
  requestSeq += 1;
  useUi.setState({
    activePreset: preset,
    cameraRequest: { seq: requestSeq, preset },
    openPopover: 'none',
  });
}

export function clearActivePreset() {
  if (useUi.getState().activePreset !== null) {
    useUi.setState({ activePreset: null });
  }
}

export function selectComponent(id: string | null) {
  useUi.setState((s) => ({
    selectedComponentId: id,
    openPopover: id ? 'none' : s.openPopover,
    mobileSheetOpen: id ? false : s.mobileSheetOpen,
  }));
}

export function togglePopover(id: Exclude<PopoverId, 'none'>) {
  useUi.setState((s) => ({
    openPopover: s.openPopover === id ? 'none' : id,
    mobileSheetOpen: false,
  }));
}

export function closePopovers() {
  if (useUi.getState().openPopover !== 'none') {
    useUi.setState({ openPopover: 'none' });
  }
}

export function setPresentationMode(enabled: boolean) {
  useUi.setState({
    presentationMode: enabled,
    ...(enabled ? { openPopover: 'none', mobileSheetOpen: false, selectedComponentId: null } : {}),
  });
}

export function setMobileSheetOpen(open: boolean) {
  useUi.setState((s) => ({
    mobileSheetOpen: open,
    openPopover: open ? 'none' : s.openPopover,
    selectedComponentId: open ? null : s.selectedComponentId,
  }));
}

export function setIsFullscreen(isFullscreen: boolean) {
  useUi.setState({ isFullscreen });
}
