/*
 * From Uiverse.io by Lakshay-art - https://uiverse.io/Lakshay-art/curvy-earwig-22
 * MIT License, Copyright (c) Lakshay-art (Lakshay Gupta)
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, mixPerceptualRgba, RADIUS } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';

interface CurvySearchBarProps {
  value: string;
  placeholder: string;
  accent?: string;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
  onClear: () => void;
  reduceMotion?: boolean;
}

/**
 * Refined Hi-Fi adaptation of Uiverse curvy-earwig-22:
 * quiet charcoal input well framed by a restrained rotating accent hairline
 * when focused (zero neon violet/magenta clash or heavy blur layers).
 */
export function CurvySearchBar({
  value,
  placeholder,
  accent = COLORS.primary,
  onChangeText,
  onSubmitEditing,
  onClear,
  reduceMotion = false,
}: CurvySearchBarProps) {
  const [focused, setFocused] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;
  const clearPop = useRef(new Animated.Value(value.length > 0 ? 1 : 0)).current;
  const hasText = value.length > 0;

  useEffect(() => {
    if (reduceMotion) {
      clearPop.setValue(hasText ? 1 : 0);
      return;
    }
    Animated.spring(clearPop, {
      toValue: hasText ? 1 : 0,
      tension: 280,
      friction: 20,
      useNativeDriver: true,
    }).start();
  }, [clearPop, hasText, reduceMotion]);

  useEffect(() => {
    if (!focused || reduceMotion) {
      spin.stopAnimation();
      return;
    }
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 4200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [focused, reduceMotion, spin]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const spinSoft = mixPerceptualRgba(accent, '#18181C', 0.65);

  return (
    <View style={styles.outer}>
      <View style={styles.borderClip}>
        {focused ? (
          <Animated.View style={[styles.spinnerWrap, { transform: [{ rotate }] }]}>
            <LinearGradient
              colors={['#1C1C22', spinSoft, accent, '#1C1C22', 'rgba(255,255,255,0.34)', spinSoft, '#1C1C22']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ) : (
          <LinearGradient
            colors={[COLORS.hairlineStrong, COLORS.hairlineSoft, COLORS.hairlineStrong]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        <View style={styles.inner}>
          <Ionicons
            name="search"
            size={17}
            color={focused ? accent : COLORS.inkDim}
          />
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmitEditing}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            placeholderTextColor={COLORS.inkDim}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel={placeholder}
            style={styles.input}
          />
          <Animated.View
            pointerEvents={hasText ? 'auto' : 'none'}
            style={[
              styles.clearWrap,
              {
                opacity: clearPop,
                transform: [
                  {
                    scale: clearPop.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.35, 1],
                    }),
                  },
                  {
                    translateX: clearPop.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <GlassPressable
              onPress={onClear}
              hitSlop={4}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              accessibilityElementsHidden={!hasText}
              importantForAccessibility={hasText ? 'auto' : 'no-hide-descendants'}
            >
              <Ionicons name="close-circle" size={18} color={COLORS.inkMuted} />
            </GlassPressable>
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: RADIUS.md + 1,
  },
  borderClip: {
    borderRadius: RADIUS.md + 1,
    padding: 1.25,
    overflow: 'hidden',
    position: 'relative',
  },
  spinnerWrap: {
    position: 'absolute',
    width: 520,
    height: 520,
    left: '50%',
    top: '50%',
    marginLeft: -260,
    marginTop: -260,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    paddingLeft: 13,
    paddingRight: 4,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.ink,
    paddingVertical: 10,
  },
  clearWrap: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
