/*
 * Adapted from Liquid Glass UI (glass-accordion.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  try {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  } catch {
    // Fabric/New Architecture handles LayoutAnimation natively
  }
}

interface GlassAccordionProps {
  title: string;
  summary?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  accent?: string;
  expanded: boolean;
  reduceMotion?: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

/**
 * Collapsible frosted glass card section matching Rudra's charcoal Hi-Fi groups.
 */
export function GlassAccordion({
  title,
  summary,
  icon,
  accent = COLORS.primary,
  expanded,
  reduceMotion = false,
  onToggle,
  children,
}: GlassAccordionProps) {
  const rot = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      rot.setValue(expanded ? 1 : 0);
      return;
    }
    Animated.timing(rot, {
      toValue: expanded ? 1 : 0,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [expanded, reduceMotion, rot]);

  const handlePress = () => {
    if (!reduceMotion) {
      LayoutAnimation.configureNext(
        LayoutAnimation.create(200, LayoutAnimation.Types.easeInEaseOut, LayoutAnimation.Properties.opacity)
      );
    }
    onToggle();
  };

  const chevronRotate = rot.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={styles.card}>
      <GlassPressable
        haptic
        scaleTo={0.99}
        onPress={handlePress}
        style={styles.header}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${title}${summary ? `, ${summary}` : ''}`}
      >
        {icon ? (
          <View style={styles.iconBadge}>
            <Ionicons name={icon} size={17} color={expanded ? accent : COLORS.inkMuted} />
          </View>
        ) : null}
        <View style={styles.titleCol}>
          <Text style={styles.title}>{title}</Text>
          {!expanded && summary ? (
            <Text numberOfLines={1} style={styles.summary}>
              {summary}
            </Text>
          ) : null}
        </View>
        <Animated.View style={{ transform: [{ rotate: chevronRotate }] }}>
          <Ionicons name="chevron-down" size={18} color={COLORS.inkDim} />
        </Animated.View>
      </GlassPressable>

      {expanded ? <View style={styles.body}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.obsidianElevated,
    borderRadius: RADIUS.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingHorizontal: SPACING.lg,
    minHeight: 56,
    paddingVertical: 12,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 15.5,
    color: COLORS.ink,
  },
  summary: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkDim,
    marginTop: 1,
  },
  body: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 4,
    paddingBottom: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.hairline,
  },
});
