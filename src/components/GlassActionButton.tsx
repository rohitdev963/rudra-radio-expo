/*
 * Adapted from Liquid Glass UI (glass-action-button.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';

interface GlassActionButtonProps {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accent?: string;
  textColor?: string;
  reduceMotion?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Tactile pill CTA echoing glass-action-button.tsx:
 * pressing compresses the droplet pill slightly and glides the icon inward.
 */
export function GlassActionButton({
  label,
  icon = 'arrow-forward',
  accent = COLORS.primary,
  textColor = COLORS.obsidian,
  reduceMotion = false,
  onPress,
  style,
  accessibilityLabel,
}: GlassActionButtonProps) {
  const press = useRef(new Animated.Value(0)).current;

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.timing(press, {
      toValue: 1,
      duration: 100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(press, {
      toValue: 0,
      tension: 260,
      friction: 18,
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    triggerSelectionHaptic();
    onPress();
  };

  const scale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] });
  const iconX = press.interpolate({ inputRange: [0, 1], outputRange: [0, 3] });
  const iconScale = press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] });

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Animated.View
        style={[
          styles.btn,
          { backgroundColor: accent, transform: [{ scale }] },
          style,
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.sheen}
        />
        <Animated.View style={{ transform: [{ translateX: iconX }, { scale: iconScale }] }}>
          <Ionicons name={icon} size={17} color={textColor} />
        </Animated.View>
        <Text style={[styles.label, { color: textColor }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
    position: 'relative',
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '52%',
  },
  label: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
  },
});
