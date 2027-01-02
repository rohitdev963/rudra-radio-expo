import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

export type NativeTransportAction = 'toggle' | 'next' | 'prev';

export interface NativePlaybackPayload {
  title: string;
  subtitle: string;
  isPlaying: boolean;
  isLiveRadio: boolean;
  accent: string;
  artworkUrl?: string;
  progressPct: number;
  hasTrack: boolean;
}

export interface EqualizerState {
  supported: boolean;
  attached: boolean;
  sessionId: number;
  enabled: boolean;
  preset: string;
  bandsMb: number[];
  minMb: number;
  maxMb: number;
  centerFreqsHz: number[];
  bassBoost: number; // 0..1000
}

export interface EqPresetDef {
  id: string;
  label: string;
  bandsMb: readonly [number, number, number, number, number];
}

export const EQ_PRESETS: readonly EqPresetDef[] = [
  { id: 'flat', label: 'Flat', bandsMb: [0, 0, 0, 0, 0] },
  { id: 'bass', label: 'Bass', bandsMb: [550, 320, 40, -40, 120] },
  { id: 'vocal', label: 'Vocal', bandsMb: [-180, 120, 420, 320, 60] },
  { id: 'night', label: 'Night', bandsMb: [280, 160, -120, -240, -180] },
  { id: 'rock', label: 'Rock', bandsMb: [420, 180, -140, 260, 440] },
  { id: 'lofi', label: 'Lo-Fi', bandsMb: [360, 220, 40, -320, -520] },
];

export const DEFAULT_EQ_STATE: EqualizerState = {
  supported: false,
  attached: false,
  sessionId: 0,
  enabled: false,
  preset: 'flat',
  bandsMb: [0, 0, 0, 0, 0],
  minMb: -1200,
  maxMb: 1200,
  centerFreqsHz: [60, 230, 910, 3600, 14000],
  bassBoost: 0,
};

interface NativeEventSub {
  remove: () => void;
}

interface RudraNativeModuleShape {
  syncPlaybackState: (payload: NativePlaybackPayload) => Promise<boolean>;
  getEqualizerState: () => Promise<EqualizerState>;
  setEqualizerEnabled: (enabled: boolean) => Promise<EqualizerState>;
  setEqualizerBand: (index: number, gainMb: number) => Promise<EqualizerState>;
  applyEqualizerPreset: (presetId: string, bandsMb: number[]) => Promise<EqualizerState>;
  setBassBoost: (strength: number) => Promise<EqualizerState>;
  consumePendingAction: () => string;
  addListener?: (
    eventName: 'onNativeAction',
    listener: (evt: { action?: string }) => void
  ) => NativeEventSub;
}

const nativeMod =
  Platform.OS === 'android'
    ? requireOptionalNativeModule<RudraNativeModuleShape>('RudraNative')
    : null;

export function isRudraNativeAvailable(): boolean {
  return nativeMod !== null;
}

export function syncNativePlaybackState(payload: NativePlaybackPayload): void {
  if (!nativeMod) return;
  nativeMod.syncPlaybackState(payload).catch(() => {});
}

export async function getEqualizerState(): Promise<EqualizerState> {
  if (!nativeMod) return DEFAULT_EQ_STATE;
  try {
    return await nativeMod.getEqualizerState();
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

export async function setEqualizerEnabled(enabled: boolean): Promise<EqualizerState> {
  if (!nativeMod) return DEFAULT_EQ_STATE;
  try {
    return await nativeMod.setEqualizerEnabled(enabled);
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

export async function setEqualizerBand(index: number, gainMb: number): Promise<EqualizerState> {
  if (!nativeMod) return DEFAULT_EQ_STATE;
  try {
    return await nativeMod.setEqualizerBand(index, Math.round(gainMb));
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

export async function applyEqualizerPreset(
  presetId: string,
  bandsMb: readonly number[]
): Promise<EqualizerState> {
  if (!nativeMod) return DEFAULT_EQ_STATE;
  try {
    return await nativeMod.applyEqualizerPreset(presetId, [...bandsMb]);
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

export async function setBassBoost(strength: number): Promise<EqualizerState> {
  if (!nativeMod) return DEFAULT_EQ_STATE;
  try {
    return await nativeMod.setBassBoost(Math.round(Math.max(0, Math.min(1000, strength))));
  } catch {
    return DEFAULT_EQ_STATE;
  }
}

export function consumePendingNativeAction(): NativeTransportAction | null {
  if (!nativeMod) return null;
  try {
    const act = nativeMod.consumePendingAction();
    if (act === 'toggle' || act === 'next' || act === 'prev') return act;
    return null;
  } catch {
    return null;
  }
}

export function subscribeNativeActions(
  handler: (action: NativeTransportAction) => void
): () => void {
  if (!nativeMod || typeof nativeMod.addListener !== 'function') return () => {};
  try {
    const sub = nativeMod.addListener('onNativeAction', (evt) => {
      const act = evt?.action;
      if (act === 'toggle' || act === 'next' || act === 'prev') {
        handler(act);
      }
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  } catch {
    return () => {};
  }
}
