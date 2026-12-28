import React, { createContext, useContext } from 'react';
import { Platform, StatusBar } from 'react-native';

export interface EdgeInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const DEFAULT_INSETS: EdgeInsets = { top: 0, bottom: 0, left: 0, right: 0 };

const SafeInsetsContext = createContext<EdgeInsets>(DEFAULT_INSETS);

/**
 * Lightweight zero-C++ safe-area context used with standard Android window
 * insets (`edgeToEdgeEnabled=false`) where the OS reserves status/nav bars.
 */
export function SafeAreaProvider({ children }: { children: React.ReactNode }) {
  return (
    <SafeInsetsContext.Provider value={DEFAULT_INSETS}>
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
