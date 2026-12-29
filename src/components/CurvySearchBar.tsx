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
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';

interface CurvySearchBarProps {
  value: string;
  placeholder: string;
  onChangeText: (text: string) => void;
  onSubmitEditing?: () => void;
  onClear: () => void;
  reduceMotion?: boolean;
}

/**
 * Native React Native adaptation of Uiverse curvy-earwig-22:
 * deep #010201 search field framed by rotating violet (#402FB5) & magenta (#CF30AA)
 * glow borders when focused, with zero heavy CSS blur layers.
 */
export function CurvySearchBar({
  value,
  placeholder,
  onChangeText,
  onSubmitEditing,
  onClear,
  reduceMotion = false,
}: CurvySearchBarProps) {
  const [focused, setFocused] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;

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

  return (
    <View style={[styles.outerGlow, focused ? styles.outerGlowFocused : null]}>
      <View style={styles.borderClip}>
        {focused ? (
          <Animated.View style={[styles.spinnerWrap, { transform: [{ rotate }] }]}>
            <LinearGradient
              colors={['#1C191C', '#402FB5', '#A099D8', '#1C191C', '#CF30AA', '#DFA2DA', '#1C191C']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        ) : (
          <LinearGradient
            colors={['rgba(64,47,181,0.38)', 'rgba(255,255,255,0.08)', 'rgba(207,48,170,0.34)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        <View style={styles.inner}>
          <Ionicons
            name="search"
            size={17}
            color={focused ? '#E9D9EA' : COLORS.inkDim}
          />
          <TextInput
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={onSubmitEditing}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder}
            placeholderTextColor="#A9A2AA"
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
            style={styles.input}
          />
          {value.length > 0 ? (
            <GlassPressable
              onPress={onClear}
              style={styles.clearBtn}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={COLORS.inkDim} />
            </GlassPressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerGlow: {
    borderRadius: RADIUS.md + 2,
    shadowColor: '#402FB5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  outerGlowFocused: {
    shadowColor: '#CF30AA',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.42,
    shadowRadius: 12,
    elevation: 8,
  },
  borderClip: {
    borderRadius: RADIUS.md + 1,
    padding: 1.5,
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
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: RADIUS.md,
    backgroundColor: '#0A090D',
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: '#FFFFFF',
    paddingVertical: 9,
  },
  clearBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
