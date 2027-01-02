/*
 * Adapted from Liquid Glass UI (glass-button-group.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RADIUS } from '../theme/tokens';

interface GlassButtonGroupProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
  fullWidth?: boolean;
}

/**
 * Merges related controls into one cohesive frosted specular glass body
 * with subtle hairline dividers (no Android elevation shadow bleed).
 */
export function GlassButtonGroup({
  children,
  style,
  compact = false,
  fullWidth = false,
}: GlassButtonGroupProps) {
  const items = React.Children.toArray(children).filter(Boolean);
  return (
    <View
      style={[
        styles.group,
        compact ? styles.compact : null,
        fullWidth ? styles.fullWidth : null,
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.03)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.topRim}
      />
      {items.map((child, idx) => (
        <React.Fragment key={idx}>
          {idx > 0 ? <View style={styles.divider} /> : null}
          {child}
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 22, 27, 0.72)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    borderLeftColor: 'rgba(255, 255, 255, 0.12)',
    borderRightColor: 'rgba(255, 255, 255, 0.10)',
    borderBottomColor: 'rgba(0, 0, 0, 0.36)',
    overflow: 'hidden',
    position: 'relative',
  },
  compact: {
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
  fullWidth: {
    width: '100%',
    justifyContent: 'space-evenly',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
    zIndex: 2,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
});
