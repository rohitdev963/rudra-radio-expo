/*
 * Adapted from Liquid Glass UI (glass-badge.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutChangeEvent,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';

interface GlassMarqueeBadgeProps {
  text: string;
  fadeColor?: string;
  textStyle?: StyleProp<TextStyle>;
  pill?: boolean;
  style?: StyleProp<ViewStyle>;
  reduceMotion?: boolean;
}

/**
 * Flowing marquee text inside a clean clipped container (or frosted glass pill).
 * Scrolls smoothly only when text exceeds container width; otherwise stays static.
 * Uses native transform only (zero WebGL/blur overhead, honors reduced motion).
 */
export function GlassMarqueeBadge({
  text,
  fadeColor,
  textStyle,
  pill = false,
  style,
  reduceMotion = false,
}: GlassMarqueeBadgeProps) {
  const [boxW, setBoxW] = useState(0);
  const [textW, setTextW] = useState(0);
  const tx = useRef(new Animated.Value(0)).current;

  const overflow = boxW > 0 && textW > boxW + 6 ? textW - boxW + 18 : 0;

  useEffect(() => {
    tx.stopAnimation();
    tx.setValue(0);
    if (overflow <= 0 || reduceMotion) return;

    const duration = Math.max(2600, Math.min(12000, Math.round(overflow * 36)));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(tx, {
          toValue: -overflow,
          duration,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.delay(1300),
        Animated.timing(tx, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [overflow, reduceMotion, text, tx]);

  const handleBoxLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - boxW) > 1) setBoxW(w);
  };

  return (
    <View
      onLayout={handleBoxLayout}
      style={[
        styles.wrap,
        pill ? styles.pill : null,
        style,
      ]}
    >
      {pill ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.pillRim}
        />
      ) : null}

      {/* Hidden unconstrained probe to measure exact unwrapped text width on Android Yoga */}
      <View
        pointerEvents="none"
        style={styles.measureHost}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <Text
          numberOfLines={1}
          ellipsizeMode="clip"
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - textW) > 1) setTextW(w);
          }}
          style={[styles.baseText, textStyle]}
        >
          {text}
        </Text>
      </View>

      <Animated.View
        style={[
          styles.track,
          { transform: [{ translateX: tx }] },
        ]}
      >
        <Text
          numberOfLines={1}
          ellipsizeMode={overflow > 0 && !reduceMotion ? 'clip' : 'tail'}
          style={[
            styles.baseText,
            textStyle,
            overflow > 0 && !reduceMotion ? { width: textW + 24 } : null,
          ]}
        >
          {text}
        </Text>
      </Animated.View>

      {overflow > 0 && !reduceMotion && fadeColor ? (
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0)', fadeColor]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={styles.rightFade}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
  },
  pill: {
    flex: 0,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  pillRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  baseText: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.inkMuted,
  },
  measureHost: {
    position: 'absolute',
    left: 0,
    top: -999,
    width: 4000,
    flexDirection: 'row',
    opacity: 0,
  },
  rightFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 18,
  },
});
