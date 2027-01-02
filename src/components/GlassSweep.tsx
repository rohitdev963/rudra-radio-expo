/*
 * Adapted from Liquid Glass UI (glass-sweep.ts)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 * Upstream band concept: glimm.dev (MIT, Noman Ijaz)
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface GlassSweepProps {
  triggerKey: string;
  color: string;
  reduceMotion?: boolean;
}

/**
 * Lightweight native RN color-wave transition across the viewport whenever
 * `triggerKey` (e.g. playerTheme) changes. Zero WebGL/DOM overhead,
 * composite-only transform + opacity, skipped under reduced motion.
 */
export function GlassSweep({
  triggerKey,
  color,
  reduceMotion = false,
}: GlassSweepProps) {
  const { width: winW } = useWindowDimensions();
  const prevKeyRef = useRef(triggerKey);
  const progress = useRef(new Animated.Value(0)).current;
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (prevKeyRef.current === triggerKey) return;
    prevKeyRef.current = triggerKey;
    if (reduceMotion) return;

    setActive(true);
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 640,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setActive(false);
    });
  }, [progress, reduceMotion, triggerKey]);

  if (!active) return null;

  const bandW = Math.max(240, winW * 0.72);
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-bandW, winW + bandW * 0.35],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.2, 0.78, 1],
    outputRange: [0, 0.42, 0.3, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.band,
        {
          width: bandW,
          opacity,
          transform: [{ translateX }, { skewX: '-16deg' }],
        },
      ]}
    >
      <LinearGradient
        colors={[
          'rgba(255,255,255,0)',
          `${color}24`,
          `${color}88`,
          'rgba(255,255,255,0.48)',
          'rgba(255,255,255,0)',
        ]}
        locations={[0, 0.26, 0.52, 0.72, 1]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    left: 0,
    zIndex: 45,
  },
});
