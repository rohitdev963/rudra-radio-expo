import * as Haptics from 'expo-haptics';

let hapticsEnabled = true;

export function setHapticsEnabled(enabled: boolean): void {
  hapticsEnabled = enabled;
}

export function triggerSelectionHaptic(): void {
  if (!hapticsEnabled) return;
  Haptics.selectionAsync().catch(() => {});
}
