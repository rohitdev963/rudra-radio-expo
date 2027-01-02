import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

interface MorphPlayPauseProps {
  isPlaying: boolean;
  color: string;
  size?: number;
  reduceMotion?: boolean;
}

/**
 * Pure React Native morphing Play triangle <-> Pause bars icon.
 * Uses native transform + opacity only (zero SVG deps, 60/120fps).
 */
export function MorphPlayPause({
  isPlaying,
  color,
  size = 26,
  reduceMotion = false,
}: MorphPlayPauseProps) {
  const anim = useRef(new Animated.Value(isPlaying ? 1 : 0)).current;

  useEffect(() => {
    const target = isPlaying ? 1 : 0;
    if (reduceMotion) {
      anim.setValue(target);
      return;
    }
    Animated.spring(anim, {
      toValue: target,
      tension: 260,
      friction: 20,
      useNativeDriver: true,
    }).start();
  }, [anim, isPlaying, reduceMotion]);

  const barW = Math.max(4, Math.round(size * 0.24));
  const barGap = Math.max(5, Math.round(size * 0.22));
  const triHalfH = Math.round(size * 0.46);
  const triW = Math.round(size * 0.8);

  const playOpacity = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0.15, 0],
  });
  const playScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.4],
  });
  const playRotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '90deg'],
  });

  const pauseOpacity = anim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0.15, 1],
  });
  const pauseScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });
  const pauseRotate = anim.interpolate({
    inputRange: [0, 1],
    outputRange: ['-90deg', '0deg'],
  });

  return (
    <View style={[styles.wrap, { width: size, height: size }]} pointerEvents="none">
      {/* Crisp geometric Play triangle */}
      <Animated.View
        style={[
          styles.layer,
          {
            opacity: playOpacity,
            transform: [
              { translateX: Math.round(size * 0.08) },
              { rotate: playRotate },
              { scale: playScale },
            ],
          },
        ]}
      >
        <View
          style={{
            width: 0,
            height: 0,
            borderTopWidth: triHalfH,
            borderBottomWidth: triHalfH,
            borderLeftWidth: triW,
            borderTopColor: 'transparent',
            borderBottomColor: 'transparent',
            borderLeftColor: color,
            borderRadius: 2,
          }}
        />
      </Animated.View>

      {/* Crisp dual vertical Pause bars */}
      <Animated.View
        style={[
          styles.layer,
          styles.barsRow,
          {
            gap: barGap,
            opacity: pauseOpacity,
            transform: [{ rotate: pauseRotate }, { scale: pauseScale }],
          },
        ]}
      >
        <View
          style={{
            width: barW,
            height: Math.round(size * 0.88),
            borderRadius: Math.round(barW / 2),
            backgroundColor: color,
          }}
        />
        <View
          style={{
            width: barW,
            height: Math.round(size * 0.88),
            borderRadius: Math.round(barW / 2),
            backgroundColor: color,
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  layer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barsRow: {
    flexDirection: 'row',
  },
});
