import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface EqBarsProps {
  active: boolean;
  color?: string;
  size?: 'sm' | 'md';
  reduceMotion?: boolean;
}

const BAR_COUNT = 5;
const IDLE_SCALES = [0.28, 0.45, 0.62, 0.36, 0.5];
const DURATIONS = [410, 540, 360, 490, 430];
const PEAKS = [0.95, 0.72, 1.0, 0.82, 0.66];
const TROUGHS = [0.22, 0.30, 0.18, 0.28, 0.24];

export function EqBars({
  active,
  color = COLORS.primary,
  size = 'sm',
  reduceMotion = false,
}: EqBarsProps) {
  const scales = useRef(IDLE_SCALES.map((v) => new Animated.Value(v))).current;

  useEffect(() => {
    if (!active || reduceMotion) {
      scales.forEach((anim, idx) => {
        anim.stopAnimation();
        Animated.timing(anim, {
          toValue: active ? IDLE_SCALES[idx] + 0.22 : IDLE_SCALES[idx] * 0.75,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
      });
      return;
    }

    const loops = scales.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(anim, {
            toValue: PEAKS[idx],
            duration: DURATIONS[idx],
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: TROUGHS[idx],
            duration: DURATIONS[idx] + 40,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      )
    );
    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [active, reduceMotion, scales]);

  const barWidth = size === 'md' ? 4 : 2.5;
  const barHeight = size === 'md' ? 22 : 14;
  const gap = size === 'md' ? 3.5 : 2;

  return (
    <View style={[styles.row, { height: barHeight, gap }]}>
      {Array.from({ length: BAR_COUNT }).map((_, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.bar,
            {
              width: barWidth,
              height: barHeight,
              backgroundColor: color,
              transform: [{ scaleY: scales[idx] }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  bar: {
    borderRadius: 99,
  },
});
