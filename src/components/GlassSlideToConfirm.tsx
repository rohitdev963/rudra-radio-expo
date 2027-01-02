/*
 * Adapted from Liquid Glass UI (glass-slide-to-confirm.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';

interface GlassSlideToConfirmProps {
  label: string;
  confirmColor?: string;
  reduceMotion?: boolean;
  onConfirm: () => void;
}

const TRACK_H = 52;
const THUMB_SIZE = 44;
const PAD = 4;
const CONFIRM_THRESHOLD = 0.84;

/**
 * Tactile frosted glass slide-to-confirm guard for destructive actions.
 * Dragging the glass thumb past 84% triggers `onConfirm`; releasing early
 * springs cleanly back to start. Shimmer band drifts across the label at rest.
 */
export function GlassSlideToConfirm({
  label,
  confirmColor = COLORS.danger,
  reduceMotion = false,
  onConfirm,
}: GlassSlideToConfirmProps) {
  const [trackW, setTrackW] = useState(240);
  const maxTravelRef = useRef(188);
  const confirmedRef = useRef(false);
  const mountedRef = useRef(true);
  const onConfirmRef = useRef(onConfirm);
  onConfirmRef.current = onConfirm;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const dragX = useRef(new Animated.Value(0)).current;
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      shimmer.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 1850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(500),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, shimmer]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !confirmedRef.current,
        onMoveShouldSetPanResponder: (_, gs) =>
          !confirmedRef.current && Math.abs(gs.dx) > 4 && Math.abs(gs.dx) >= Math.abs(gs.dy),
        onPanResponderMove: (_, gs) => {
          if (confirmedRef.current) return;
          const max = Math.max(1, maxTravelRef.current);
          const clamped = Math.max(0, Math.min(max, gs.dx));
          dragX.setValue(clamped);
          if (clamped >= max * CONFIRM_THRESHOLD) {
            confirmedRef.current = true;
            triggerSelectionHaptic();
            Animated.spring(dragX, {
              toValue: max,
              tension: 240,
              friction: 22,
              useNativeDriver: true,
            }).start(() => {
              if (mountedRef.current) onConfirmRef.current();
            });
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (confirmedRef.current) return;
          const max = Math.max(1, maxTravelRef.current);
          if (gs.dx >= max * CONFIRM_THRESHOLD) {
            confirmedRef.current = true;
            triggerSelectionHaptic();
            onConfirmRef.current();
            return;
          }
          Animated.spring(dragX, {
            toValue: 0,
            tension: 220,
            friction: 18,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () => {
          if (confirmedRef.current) return;
          Animated.spring(dragX, {
            toValue: 0,
            tension: 220,
            friction: 18,
            useNativeDriver: true,
          }).start();
        },
      }),
    [dragX]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) {
      setTrackW(w);
      maxTravelRef.current = Math.max(1, w - THUMB_SIZE - PAD * 2);
    }
  };

  const maxTravel = Math.max(1, trackW - THUMB_SIZE - PAD * 2);
  const labelOpacity = dragX.interpolate({
    inputRange: [0, maxTravel * 0.55],
    outputRange: [1, 0.1],
    extrapolate: 'clamp',
  });
  const shimmerX = shimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-120, trackW + 40],
  });
  const fillScaleX = dragX.interpolate({
    inputRange: [0, maxTravel],
    outputRange: [0.001, 1],
    extrapolate: 'clamp',
  });

  return (
    <View
      onLayout={handleLayout}
      style={styles.track}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}. Slide thumb to confirm`}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate' && !confirmedRef.current) {
          confirmedRef.current = true;
          triggerSelectionHaptic();
          onConfirm();
        }
      }}
      {...panResponder.panHandlers}
    >
      {/* Trailing fill following the thumb */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fillWrap,
          {
            backgroundColor: `${confirmColor}36`,
            transform: [
              { translateX: -trackW / 2 },
              { scaleX: fillScaleX },
              { translateX: trackW / 2 },
            ],
          },
        ]}
      />

      {/* Centered dimmed label with drifting shimmer band */}
      <Animated.View pointerEvents="none" style={[styles.labelWrap, { opacity: labelOpacity }]}>
        <Text numberOfLines={1} style={styles.label}>
          {label}
        </Text>
        <Animated.View
          style={[
            styles.shimmerBand,
            { transform: [{ translateX: shimmerX }, { skewX: '-20deg' }] },
          ]}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </Animated.View>

      {/* Glass thumb with chevron */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            borderColor: `${confirmColor}88`,
            transform: [{ translateX: dragX }],
          },
        ]}
      >
        <LinearGradient
          colors={[`${confirmColor}EE`, `${confirmColor}B8`]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: THUMB_SIZE / 2 }]}
        />
        <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_H,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
    borderLeftColor: 'rgba(255, 255, 255, 0.12)',
    borderRightColor: 'rgba(255, 255, 255, 0.10)',
    borderBottomColor: 'rgba(0, 0, 0, 0.36)',
    justifyContent: 'center',
    padding: PAD,
    overflow: 'hidden',
    position: 'relative',
  },
  fillWrap: {
    position: 'absolute',
    inset: 0,
    borderRadius: RADIUS.pill,
  },
  labelWrap: {
    position: 'absolute',
    left: THUMB_SIZE + 12,
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  label: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    letterSpacing: 0.15,
  },
  shimmerBand: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 64,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
