/*
 * Adapted from Liquid Glass UI (glass-toast.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, MOTION, RADIUS } from '../theme/tokens';
import { useSafeAreaInsets } from '../context/SafeInsets';
import { GlassPressable } from './GlassPressable';

export interface GlassToastData {
  id: number;
  title: string;
  description?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: 'neutral' | 'accent' | 'danger';
  actionLabel?: string;
  onAction?: () => void;
}

interface GlassToastProps {
  toast: GlassToastData | null;
  accent?: string;
  reduceMotion?: boolean;
  onDismiss: () => void;
}

const AUTO_DISMISS_MS = 2800;

/**
 * Floating frosted specular glass toast pill with Card rim highlight,
 * optional Undo/action button, auto-dismiss, and swipe-up/side dismiss
 * with finger velocity (no WebGL/DOM overhead, zero elevation shadow bleed).
 */
export function GlassToast({
  toast,
  accent = COLORS.primary,
  reduceMotion = false,
  onDismiss,
}: GlassToastProps) {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-28)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onDismissRef = useRef(onDismiss);
  const reduceMotionRef = useRef(reduceMotion);
  onDismissRef.current = onDismiss;
  reduceMotionRef.current = reduceMotion;

  const animateOut = (toY = -34, toX = 0) => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
    if (reduceMotionRef.current) {
      onDismissRef.current();
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 0,
        duration: 180,
        easing: MOTION.easeDrawer,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: toY,
        duration: 190,
        easing: MOTION.easeDrawer,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: toX,
        duration: 190,
        easing: MOTION.easeDrawer,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onDismissRef.current();
    });
  };

  useEffect(() => {
    if (!toast) return;
    if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    translateX.setValue(0);
    if (reduceMotion) {
      translateY.setValue(0);
      opacity.setValue(1);
    } else {
      translateY.setValue(-26);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(translateY, {
          toValue: 0,
          tension: 240,
          friction: 22,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 180,
          easing: MOTION.easeOut,
          useNativeDriver: true,
        }),
      ]).start();
    }
    dismissTimerRef.current = setTimeout(() => animateOut(-28, 0), AUTO_DISMISS_MS);
    return () => {
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = null;
      }
    };
  }, [toast?.id, reduceMotion]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) => gs.dy < -6 || Math.abs(gs.dx) > 12,
        onPanResponderMove: (_, gs) => {
          if (gs.dy < 0) translateY.setValue(gs.dy);
          if (Math.abs(gs.dx) > 4) translateX.setValue(gs.dx);
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy < -24 || gs.vy < -0.5) {
            animateOut(-64, gs.dx);
          } else if (Math.abs(gs.dx) > 68 || Math.abs(gs.vx) > 0.7) {
            animateOut(0, gs.dx > 0 ? 220 : -220);
          } else {
            Animated.parallel([
              Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
              Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
            ]).start();
          }
        },
      }),
    []
  );

  if (!toast) return null;

  const iconColor =
    toast.tone === 'danger'
      ? COLORS.danger
      : toast.tone === 'accent'
        ? accent
        : COLORS.primary;
  const iconName = toast.icon ?? 'checkmark-circle';

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          top: insets.top + 8,
          opacity,
          transform: [{ translateY }, { translateX }],
        },
      ]}
      {...panResponder.panHandlers}
    >
      <View
        style={styles.pill}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(42, 42, 50, 0.96)', 'rgba(22, 22, 28, 0.97)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRim}
        />

        <Ionicons name={iconName} size={18} color={iconColor} />

        <View style={styles.textCol}>
          <Text numberOfLines={1} style={styles.title}>
            {toast.title}
          </Text>
          {toast.description ? (
            <Text numberOfLines={1} style={styles.desc}>
              {toast.description}
            </Text>
          ) : null}
        </View>

        {toast.actionLabel && toast.onAction ? (
          <GlassPressable
            haptic
            hitSlop={6}
            scaleTo={0.92}
            onPress={() => {
              const fn = toast.onAction;
              animateOut(-28, 0);
              fn?.();
            }}
            style={[styles.actionBtn, { borderColor: `${accent}55` }]}
            accessibilityRole="button"
            accessibilityLabel={toast.actionLabel}
          >
            <Text style={[styles.actionText, { color: accent }]}>
              {toast.actionLabel}
            </Text>
          </GlassPressable>
        ) : null}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 50,
    elevation: 40,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 420,
    width: '100%',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: RADIUS.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
    borderLeftColor: 'rgba(255, 255, 255, 0.14)',
    borderRightColor: 'rgba(255, 255, 255, 0.10)',
    borderBottomColor: 'rgba(0, 0, 0, 0.45)',
    overflow: 'hidden',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  desc: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.inkMuted,
    marginTop: 1,
  },
  actionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: StyleSheet.hairlineWidth,
  },
  actionText: {
    fontFamily: FONTS.heading,
    fontSize: 12,
  },
});
