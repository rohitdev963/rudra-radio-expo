/*
 * Adapted from Liquid Glass UI (controls/RangeSlider.tsx & controls/glass/physics.ts)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';
import { GlassCounter } from './GlassCounter';

interface GlassVolumeSliderProps {
  value: number;
  isMuted: boolean;
  accent?: string;
  reduceMotion?: boolean;
  onChange: (next: number) => void;
}

const REST_THUMB_W = 22;
const REST_THUMB_H = 14;
const TRACK_H = 6;

/**
 * Pure React Native adaptation of liquid-glass RangeSlider:
 * resting frosted pill swells into a wider clear specular lens while held
 * (matching PRESS { omega: 16, zeta: 0.6 }), stretches subtly with drag speed,
 * and drives a rolling GlassCounter readout (0–100%).
 */
export function GlassVolumeSlider({
  value,
  isMuted,
  accent = COLORS.primary,
  reduceMotion = false,
  onChange,
}: GlassVolumeSliderProps) {
  const [trackW, setTrackW] = useState(1);
  const trackWRef = useRef(1);
  const onChangeRef = useRef(onChange);
  const lastStepRef = useRef(Math.round((isMuted ? 0 : value) * 4));
  const lastMoveXRef = useRef(0);
  const lastMoveTsRef = useRef(0);
  const draggingRef = useRef(false);
  const [dragValue, setDragValue] = useState(value);
  const [dragging, setDragging] = useState(false);

  onChangeRef.current = onChange;

  const pressAnim = useRef(new Animated.Value(0)).current;
  const stretchAnim = useRef(new Animated.Value(0)).current;

  const shownValue = isMuted && !dragging ? 0 : dragging ? dragValue : value;
  const pct = Math.round(Math.max(0, Math.min(1, shownValue)) * 100);

  useEffect(() => {
    const target = dragging ? 1 : 0;
    if (reduceMotion) {
      pressAnim.setValue(target);
      if (!dragging) stretchAnim.setValue(0);
      return;
    }
    // PRESS spring { omega: 16, zeta: 0.6 } => tension ~ 256, friction ~ 19
    Animated.spring(pressAnim, {
      toValue: target,
      tension: 256,
      friction: 19,
      useNativeDriver: true,
    }).start();
    if (!dragging) {
      Animated.spring(stretchAnim, {
        toValue: 0,
        tension: 200,
        friction: 16,
        useNativeDriver: true,
      }).start();
    }
  }, [dragging, pressAnim, reduceMotion, stretchAnim]);

  const applyFromX = (x: number, triggerHaptics: boolean) => {
    const usable = Math.max(1, trackWRef.current);
    const ratio = Math.max(0, Math.min(1, x / usable));
    setDragValue(ratio);
    onChangeRef.current(ratio);
    if (triggerHaptics) {
      const bucket = Math.round(ratio * 4);
      if (bucket !== lastStepRef.current) {
        lastStepRef.current = bucket;
        if (bucket === 0 || bucket === 4) {
          triggerSelectionHaptic();
        }
      }
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) >= Math.abs(gs.dy) * 0.8,
        onPanResponderGrant: (e) => {
          draggingRef.current = true;
          setDragging(true);
          lastMoveXRef.current = e.nativeEvent.locationX;
          lastMoveTsRef.current = Date.now();
          applyFromX(e.nativeEvent.locationX, true);
        },
        onPanResponderMove: (e) => {
          const x = e.nativeEvent.locationX;
          const now = Date.now();
          const dt = Math.max(8, now - lastMoveTsRef.current);
          const speed = Math.abs(x - lastMoveXRef.current) / dt;
          lastMoveXRef.current = x;
          lastMoveTsRef.current = now;
          if (!reduceMotion) {
            stretchAnim.setValue(Math.min(1, speed * 0.45));
          }
          applyFromX(x, true);
        },
        onPanResponderRelease: () => {
          draggingRef.current = false;
          setDragging(false);
        },
        onPanResponderTerminate: () => {
          draggingRef.current = false;
          setDragging(false);
        },
      }),
    [reduceMotion, stretchAnim]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = Math.max(1, e.nativeEvent.layout.width);
    trackWRef.current = w;
    setTrackW(w);
  };

  const thumbCenterX = Math.max(
    REST_THUMB_W / 2,
    Math.min(trackW - REST_THUMB_W / 2, shownValue * trackW)
  );

  const scaleX = Animated.add(
    pressAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.56] }),
    stretchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.24] })
  );
  const scaleY = Animated.add(
    pressAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.62] }),
    stretchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -0.16] })
  );
  const frostOpacity = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 0.22],
  });
  const rimOpacity = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  return (
    <View style={styles.wrap}>
      <View
        onLayout={handleLayout}
        style={styles.touchArea}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Playback volume"
        accessibilityValue={{ min: 0, max: 100, now: pct }}
        {...panResponder.panHandlers}
      >
        {/* Recessed track */}
        <View pointerEvents="none" style={styles.track}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.round(Math.max(0, Math.min(1, shownValue)) * 1000) / 10}%`,
                backgroundColor: isMuted ? COLORS.inkDim : accent,
              },
            ]}
          />
        </View>

        {/* Pill thumb swelling into a clear specular glass lens */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumbLens,
            {
              left: thumbCenterX - REST_THUMB_W / 2,
              borderColor: isMuted ? 'rgba(255,255,255,0.28)' : `${accent}88`,
              transform: [{ scaleX }, { scaleY }],
            },
          ]}
        >
          {/* Resting frosted white pill core */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: frostOpacity, borderRadius: 99, backgroundColor: '#F5F5F7' }]} />
          {/* Clear glass specular sheen while expanded */}
          <Animated.View style={[StyleSheet.absoluteFill, { opacity: rimOpacity }]}>
            <LinearGradient
              colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.22)']}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={[StyleSheet.absoluteFill, { borderRadius: 99 }]}
            />
          </Animated.View>
        </Animated.View>
      </View>

      <View style={styles.counterBox}>
        <GlassCounter
          value={pct}
          suffix="%"
          fontSize={11.5}
          color={isMuted ? COLORS.danger : COLORS.inkMuted}
          reduceMotion={reduceMotion}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  touchArea: {
    flex: 1,
    height: 44,
    justifyContent: 'center',
    position: 'relative',
  },
  track: {
    height: TRACK_H,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  fill: {
    height: TRACK_H,
    borderRadius: 99,
  },
  thumbLens: {
    position: 'absolute',
    width: REST_THUMB_W,
    height: REST_THUMB_H,
    borderRadius: 99,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  counterBox: {
    minWidth: 38,
    alignItems: 'flex-end',
  },
});
