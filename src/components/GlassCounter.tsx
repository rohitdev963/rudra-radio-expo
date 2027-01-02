/*
 * Adapted from Liquid Glass UI (glass-counter.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 * Upstream reel concept: Jakub Antalik's Transitions.dev "Spinning counter"
 */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { COLORS, FONTS } from '../theme/tokens';

/**
 * Exact timing/scale constants from liquid-glass glass-counter.tsx REEL.
 */
const REEL = {
  stepDur: 130,
  sideScale: 0.7,
  sideOpacity: 0.17,
  anticScale: 0.94,
  landDur: 420,
  landPeak: 1.03,
} as const;

interface DigitColumnProps {
  digit: string;
  direction: 1 | -1;
  fontSize: number;
  color: string;
  textStyle?: StyleProp<TextStyle>;
  reduceMotion: boolean;
}

function DigitColumn({
  digit,
  direction,
  fontSize,
  color,
  textStyle,
  reduceMotion,
}: DigitColumnProps) {
  const [prevDigit, setPrevDigit] = useState(digit);
  const [shownDigit, setShownDigit] = useState(digit);
  const anim = useRef(new Animated.Value(1)).current;
  const landScale = useRef(new Animated.Value(1)).current;
  const isFirstRef = useRef(true);

  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      setShownDigit(digit);
      setPrevDigit(digit);
      return;
    }
    if (digit === shownDigit) return;
    if (reduceMotion) {
      setPrevDigit(digit);
      setShownDigit(digit);
      anim.setValue(1);
      landScale.setValue(1);
      return;
    }

    setPrevDigit(shownDigit);
    setShownDigit(digit);
    anim.setValue(0);
    landScale.setValue(REEL.anticScale);

    Animated.parallel([
      Animated.timing(anim, {
        toValue: 1,
        duration: REEL.stepDur + 40,
        easing: Easing.bezier(0.35, -0.02, 0.43, 1),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(landScale, {
          toValue: REEL.landPeak,
          duration: 130,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(landScale, {
          toValue: 1,
          tension: 240,
          friction: 18,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [anim, digit, landScale, reduceMotion, shownDigit]);

  const cellH = Math.ceil(fontSize * 1.32);
  const travel = cellH * 0.62;
  const isNumber = /^[0-9]$/.test(digit);

  if (!isNumber) {
    return (
      <View style={[styles.cell, { height: cellH }]}>
        <Text style={[styles.digitText, { fontSize, color, lineHeight: cellH }, textStyle]}>
          {digit}
        </Text>
      </View>
    );
  }

  const outY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -direction * travel],
  });
  const outOpacity = anim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [1, REEL.sideOpacity, 0],
  });
  const outScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, REEL.sideScale],
  });

  const inY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [direction * travel, 0],
  });
  const inOpacity = anim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, REEL.sideOpacity, 1],
  });

  return (
    <View style={[styles.cell, { height: cellH, width: Math.ceil(fontSize * 0.64) }]}>
      {prevDigit !== shownDigit ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.layer,
            {
              opacity: outOpacity,
              transform: [{ translateY: outY }, { scale: outScale }],
            },
          ]}
        >
          <Text style={[styles.digitText, { fontSize, color, lineHeight: cellH }, textStyle]}>
            {prevDigit}
          </Text>
        </Animated.View>
      ) : null}
      <Animated.View
        style={[
          styles.layer,
          {
            opacity: inOpacity,
            transform: [{ translateY: inY }, { scale: landScale }],
          },
        ]}
      >
        <Text style={[styles.digitText, { fontSize, color, lineHeight: cellH }, textStyle]}>
          {shownDigit}
        </Text>
      </Animated.View>
    </View>
  );
}

interface GlassCounterProps {
  value: number;
  suffix?: string;
  fontSize?: number;
  color?: string;
  textStyle?: StyleProp<TextStyle>;
  reduceMotion?: boolean;
}

/**
 * Pure React Native rolling digit counter (direction-aware drum transition,
 * zero WebGL/blur overhead, honors reduced motion).
 */
export function GlassCounter({
  value,
  suffix = '',
  fontSize = 12,
  color = COLORS.inkMuted,
  textStyle,
  reduceMotion = false,
}: GlassCounterProps) {
  const prevValRef = useRef(value);
  const direction: 1 | -1 = value >= prevValRef.current ? 1 : -1;
  useEffect(() => {
    prevValRef.current = value;
  }, [value]);

  const chars = `${Math.round(value)}${suffix}`.split('');

  return (
    <View
      style={styles.row}
      accessibilityLabel={`${Math.round(value)}${suffix}`}
    >
      {chars.map((ch, idx) => (
        <DigitColumn
          key={`c:${chars.length - idx}`}
          digit={ch}
          direction={direction}
          fontSize={fontSize}
          color={color}
          textStyle={textStyle}
          reduceMotion={reduceMotion}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  cell: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  layer: {
    position: 'absolute',
    inset: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontFamily: FONTS.mono,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
    textAlign: 'center',
  },
});
