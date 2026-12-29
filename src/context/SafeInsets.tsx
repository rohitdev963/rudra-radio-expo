import React, { createContext, useContext, useMemo } from 'react';
import { Platform, StatusBar, useWindowDimensions } from 'react-native';

export interface EdgeInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const DEFAULT_INSETS: EdgeInsets = { top: 0, bottom: 0, left: 0, right: 0 };

const SafeInsetsContext = createContext<EdgeInsets>(DEFAULT_INSETS);

/**
 * Lightweight zero-C++ safe-area context.
 * Android 16 (targetSdk 36) enforces edge-to-edge drawing even when
 * edgeToEdgeEnabled=false, so we always reserve StatusBar.currentHeight
 * at the top across all screens and in-window overlays.
 */
export function SafeAreaProvider({ children }: { children: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const insets = useMemo<EdgeInsets>(() => {
    void width;
    void height;
    const top =
      Platform.OS === 'android'
        ? Math.max(Math.ceil(StatusBar.currentHeight ?? 36), 32)
        : 44;
    return { top, bottom: 0, left: 0, right: 0 };
  }, [width, height]);

  return (
    <SafeInsetsContext.Provider value={insets}>
      {children}
    </SafeInsetsContext.Provider>
  );
}

export function useSafeAreaInsets(): EdgeInsets {
  return useContext(SafeInsetsContext);
}

export function getTranslucentStatusBarHeight(): number {
  if (Platform.OS === 'android') {
    return StatusBar.currentHeight ?? 24;
  }
  return 44;
}
