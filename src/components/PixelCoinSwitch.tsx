/*
 * From Uiverse.io by santhosh_2608 - https://uiverse.io/santhosh_2608/foolish-elephant-3
 * MIT License, Copyright (c) santhosh_2608 (Santhosh Reddy)
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { triggerSelectionHaptic } from '../utils/haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../theme/tokens';

interface PixelCoinSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  onColor?: string;
  offColor?: string;
  accessibilityLabel?: string;
  reduceMotion?: boolean;
}

type Rect = readonly [number, number, number, number];

// Exact 8x8 pixel checkmark & cross from foolish-elephant-3 SVG paths.
const CHECK_RECTS: readonly Rect[] = [
  [1, 4, 2, 2],
  [2, 5, 2, 2],
  [3, 6, 2, 2],
  [4, 4, 2, 3],
  [5, 2, 2, 3],
  [6, 0, 2, 3],
];

const CROSS_RECTS: readonly Rect[] = [
  [3, 3, 2, 2],
  [2, 2, 2, 2],
  [1, 1, 2, 2],
  [4, 2, 2, 2],
  [5, 1, 2, 2],
  [2, 4, 2, 2],
  [1, 5, 2, 2],
  [4, 4, 2, 2],
  [5, 5, 2, 2],
];

// Exact 16x16 pixel sad & happy faces from foolish-elephant-3 SVG paths.
const SAD_FACE_RECTS: readonly Rect[] = [
  [3, 2, 3, 1],
  [10, 2, 3, 1],
  [4, 4, 2, 3],
  [10, 4, 2, 3],
  [3, 11, 2, 2],
  [11, 11, 2, 2],
  [5, 9, 6, 2],
];

const HAPPY_FACE_RECTS: readonly Rect[] = [
  [3, 2, 3, 1],
  [10, 2, 3, 1],
  [4, 4, 2, 3],
  [10, 4, 2, 3],
  [3, 9, 2, 2],
  [11, 9, 2, 2],
  [5, 11, 6, 2],
];

const TRACK_W = 64;
const TRACK_H = 34;
const TRACK_BORDER = 3;
const THUMB_SIZE = 26;
const THUMB_PAD = 1;
const TRAVEL_X = TRACK_W - TRACK_BORDER * 2 - THUMB_SIZE - THUMB_PAD * 2;
const FACE_COLOR = '#16171D';

function PixelGrid({
  rects,
  gridSize,
  unit,
  color,
}: {
  rects: readonly Rect[];
  gridSize: number;
  unit: number;
  color: string;
}) {
  const dim = gridSize * unit;
  return (
    <View style={{ width: dim, height: dim, position: 'relative' }}>
      {rects.map(([x, y, w, h], idx) => (
        <View
          key={idx}
          style={{
            position: 'absolute',
            left: x * unit,
            top: y * unit,
            width: w * unit,
            height: h * unit,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}

/**
 * Native React Native adaptation of Uiverse foolish-elephant-3:
 * rolling 360° pixel-coin toggle with crisp pure-View pixel check/cross/face
 * grids (zero SVG deps), diagonal sheen sweep, overshoot bounce, and press squash.
 * Uses calm Hi-Fi colors (theme accent ON, cool brushed slate OFF so all 5 themes
 * keep sharp ON/OFF contrast).
 */
export function PixelCoinSwitch({
  value,
  onValueChange,
  onColor = COLORS.primary,
  offColor = '#5E6272',
  accessibilityLabel,
  reduceMotion = false,
}: PixelCoinSwitchProps) {
  const moveAnim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const colorAnim = useRef(new Animated.Value(value ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const target = value ? 1 : 0;
    if (reduceMotion) {
      moveAnim.setValue(target);
      colorAnim.setValue(target);
      return;
    }
    Animated.parallel([
      Animated.spring(moveAnim, {
        toValue: target,
        tension: 170,
        friction: 12,
        useNativeDriver: true,
      }),
      Animated.timing(colorAnim, {
        toValue: target,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [colorAnim, moveAnim, reduceMotion, value]);

  const handlePressIn = () => {
    Animated.timing(pressScale, {
      toValue: 0.92,
      duration: 85,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 26,
      bounciness: 6,
      useNativeDriver: true,
    }).start();
  };

  const handleToggle = () => {
    triggerSelectionHaptic();
    onValueChange(!value);
  };

  const trackBg = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#0E0F12', '#101414'],
  });
  const trackBorder = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['#1B1C24', '#1E2524'],
  });
  const thumbBg = colorAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [offColor, onColor],
  });

  const thumbX = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TRAVEL_X],
  });
  const thumbRotate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const sheenX = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-34, 34],
  });

  const sadOpacity = moveAnim.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [1, 0.25, 0],
  });
  const sadRotate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-180deg'],
  });
  const sadScale = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.7],
  });

  const happyOpacity = moveAnim.interpolate({
    inputRange: [0, 0.55, 1],
    outputRange: [0, 0.25, 1],
  });
  const happyRotate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '0deg'],
  });
  const happyScale = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 1],
  });

  const indOnOpacity = moveAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.14, 0.45, 0.9],
  });
  const indOnScale = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.8, 1.12],
  });
  const indOnRotate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '5deg'],
  });

  const indOffOpacity = moveAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.72, 0.35, 0.1],
  });
  const indOffScale = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1.08, 0.8],
  });
  const indOffRotate = moveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '-5deg'],
  });

  return (
    <Pressable
      onPress={handleToggle}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View
        style={[
          styles.track,
          {
            backgroundColor: trackBg,
            borderColor: trackBorder,
          },
        ]}
      >
        {/* Subtle inset top track shadow */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.62)', 'rgba(0,0,0,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.trackInnerShadow}
        />

        {/* Pixel checkmark indicator (left / ON) */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicatorWrap,
            styles.indicatorOn,
            {
              opacity: indOnOpacity,
              transform: [{ scale: indOnScale }, { rotate: indOnRotate }],
            },
          ]}
        >
          <PixelGrid rects={CHECK_RECTS} gridSize={8} unit={1.15} color={onColor} />
        </Animated.View>

        {/* Pixel cross indicator (right / OFF) */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicatorWrap,
            styles.indicatorOff,
            {
              opacity: indOffOpacity,
              transform: [{ scale: indOffScale }, { rotate: indOffRotate }],
            },
          ]}
        >
          <PixelGrid rects={CROSS_RECTS} gridSize={8} unit={1.15} color="#A6AAB8" />
        </Animated.View>

        {/* Rolling 360° pixel coin thumb */}
        <Animated.View
          style={[
            styles.thumbOuter,
            {
              transform: [
                { translateX: thumbX },
                { rotate: thumbRotate },
                { scale: pressScale },
              ],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.thumb,
              {
                backgroundColor: thumbBg,
                shadowColor: value ? onColor : offColor,
              },
            ]}
          >
            {/* Subtle top bevel / bottom rim echoing inset box-shadows */}
            <View pointerEvents="none" style={styles.thumbTopBevel} />
            <View pointerEvents="none" style={styles.thumbBottomBevel} />

            {/* Skewed gloss sheen swipe */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.sheenWrap,
                { transform: [{ translateX: sheenX }, { skewX: '-25deg' }] },
              ]}
            >
              <LinearGradient
                colors={[
                  'rgba(255,255,255,0)',
                  'rgba(255,255,255,0.34)',
                  'rgba(255,255,255,0)',
                ]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>

            {/* Sad pixel face (OFF) */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.face,
                {
                  opacity: sadOpacity,
                  transform: [{ rotate: sadRotate }, { scale: sadScale }],
                },
              ]}
            >
              <PixelGrid rects={SAD_FACE_RECTS} gridSize={16} unit={0.92} color={FACE_COLOR} />
            </Animated.View>

            {/* Happy pixel face (ON) */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.face,
                {
                  opacity: happyOpacity,
                  transform: [{ rotate: happyRotate }, { scale: happyScale }],
                },
              ]}
            >
              <PixelGrid rects={HAPPY_FACE_RECTS} gridSize={16} unit={0.92} color={FACE_COLOR} />
            </Animated.View>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_W,
    height: TRACK_H,
    borderRadius: TRACK_H / 2,
    borderWidth: TRACK_BORDER,
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 6,
  },
  trackInnerShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 8,
  },
  indicatorWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicatorOn: {
    left: 9,
  },
  indicatorOff: {
    right: 9,
  },
  thumbOuter: {
    position: 'absolute',
    top: THUMB_PAD,
    left: THUMB_PAD,
    width: THUMB_SIZE,
    height: THUMB_SIZE,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: 2.5,
    borderColor: FACE_COLOR,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 5,
  },
  thumbTopBevel: {
    position: 'absolute',
    top: 0,
    left: 3,
    right: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  thumbBottomBevel: {
    position: 'absolute',
    bottom: 0,
    left: 3,
    right: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.24)',
  },
  sheenWrap: {
    position: 'absolute',
    top: -4,
    bottom: -4,
    width: 14,
    zIndex: 1,
  },
  face: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
});
