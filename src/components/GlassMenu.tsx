/*
 * Adapted from Liquid Glass UI (glass-menu.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 *
 * Pure React Native adaptation (Ionicons + Animated spring swell/collapse,
 * inline expandable submenus, separators, and destructive item styling).
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';

export interface GlassMenuSubItem {
  id: string;
  label: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

export interface GlassMenuItemConfig {
  id: string;
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  destructive?: boolean;
  onPress?: () => void;
  subItems?: GlassMenuSubItem[];
  emptySubText?: string;
}

export type GlassMenuEntry = GlassMenuItemConfig | 'separator';

interface GlassMenuProps {
  visible: boolean;
  title?: string;
  subtitle?: string;
  items: GlassMenuEntry[];
  accent?: string;
  reduceMotion?: boolean;
  onClose: () => void;
}

export const GlassMenu = React.memo(function GlassMenu({
  visible,
  title,
  subtitle,
  items,
  accent = COLORS.primary,
  reduceMotion = false,
  onClose,
}: GlassMenuProps) {
  const [rendered, setRendered] = useState(visible);
  const [openSubId, setOpenSubId] = useState<string | null>(null);
  const progress = useRef(new Animated.Value(0)).current;
  const snapRef = useRef({ title, subtitle, items });
  if (visible) {
    snapRef.current = { title, subtitle, items };
  }
  const viewTitle = visible ? title : snapRef.current.title;
  const viewSubtitle = visible ? subtitle : snapRef.current.subtitle;
  const viewItems = visible ? items : snapRef.current.items;

  useEffect(() => {
    if (visible) {
      setOpenSubId(null);
      setRendered(true);
      if (reduceMotion) {
        progress.setValue(1);
        return;
      }
      progress.setValue(0);
      Animated.spring(progress, {
        toValue: 1,
        tension: 180,
        friction: 16,
        useNativeDriver: true,
      }).start();
    } else if (rendered) {
      if (reduceMotion) {
        progress.setValue(0);
        setRendered(false);
        return;
      }
      Animated.timing(progress, {
        toValue: 0,
        duration: 155,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }
  }, [progress, reduceMotion, rendered, visible]);

  if (!rendered) return null;

  const cardScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.78, 1],
  });
  const cardTy = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });
  const scrimOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const handleAction = (fn?: () => void) => {
    triggerSelectionHaptic();
    onClose();
    if (fn) {
      // Run after closing initiates so toast/dialog transitions feel crisp
      requestAnimationFrame(fn);
    }
  };

  return (
    <View style={styles.host} pointerEvents="box-none">
      <Animated.View style={[styles.scrim, { opacity: scrimOpacity }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close menu"
        />
      </Animated.View>

      <Animated.View
        accessibilityRole="menu"
        style={[
          styles.card,
          {
            opacity: progress,
            transform: [{ translateY: cardTy }, { scale: cardScale }],
          },
        ]}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.01)', 'rgba(0,0,0,0.22)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: RADIUS.lg }]}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRim}
        />

        {viewTitle ? (
          <View style={styles.header}>
            <Text numberOfLines={1} style={styles.title}>
              {viewTitle}
            </Text>
            {viewSubtitle ? (
              <Text numberOfLines={1} style={styles.subtitle}>
                {viewSubtitle}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.list}>
          {viewItems.map((entry, idx) => {
            if (entry === 'separator') {
              return <View key={`sep:${idx}`} style={styles.separator} />;
            }

            const hasSub = entry.subItems !== undefined;
            const subOpen = hasSub && openSubId === entry.id;
            const fg = entry.destructive ? COLORS.danger : COLORS.ink;
            const iconColor = entry.destructive
              ? COLORS.danger
              : subOpen
                ? accent
                : COLORS.inkMuted;

            return (
              <View key={entry.id}>
                <Pressable
                  onPress={() => {
                    if (hasSub) {
                      triggerSelectionHaptic();
                      setOpenSubId((cur) => (cur === entry.id ? null : entry.id));
                    } else {
                      handleAction(entry.onPress);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.item,
                    subOpen ? { backgroundColor: 'rgba(255,255,255,0.06)' } : null,
                    pressed
                      ? {
                          backgroundColor: entry.destructive
                            ? COLORS.dangerSoft
                            : 'rgba(255,255,255,0.10)',
                        }
                      : null,
                  ]}
                  accessibilityRole="menuitem"
                  accessibilityLabel={entry.label}
                >
                  {entry.icon ? (
                    <Ionicons
                      name={entry.icon}
                      size={19}
                      color={iconColor}
                      style={styles.itemIcon}
                    />
                  ) : null}
                  <Text numberOfLines={1} style={[styles.itemLabel, { color: fg }]}>
                    {entry.label}
                  </Text>
                  {hasSub ? (
                    <Ionicons
                      name={subOpen ? 'chevron-down' : 'chevron-forward'}
                      size={16}
                      color={subOpen ? accent : COLORS.inkDim}
                    />
                  ) : null}
                </Pressable>

                {subOpen ? (
                  <View style={[styles.subWrap, { borderLeftColor: `${accent}66` }]}>
                    {entry.subItems && entry.subItems.length > 0 ? (
                      <ScrollView style={{ maxHeight: 168 }} showsVerticalScrollIndicator={false}>
                        {entry.subItems.map((sub) => (
                          <Pressable
                            key={sub.id}
                            onPress={() => handleAction(sub.onPress)}
                            style={({ pressed }) => [
                              styles.subItem,
                              pressed ? { backgroundColor: 'rgba(255,255,255,0.09)' } : null,
                            ]}
                            accessibilityRole="menuitem"
                            accessibilityLabel={sub.label}
                          >
                            {sub.icon ? (
                              <Ionicons
                                name={sub.icon}
                                size={15}
                                color={COLORS.inkMuted}
                                style={styles.subIcon}
                              />
                            ) : null}
                            <Text numberOfLines={1} style={styles.subLabel}>
                              {sub.label}
                            </Text>
                            {sub.subtitle ? (
                              <Text style={styles.subMeta}>{sub.subtitle}</Text>
                            ) : null}
                          </Pressable>
                        ))}
                      </ScrollView>
                    ) : (
                      <Text style={styles.subEmpty}>
                        {entry.emptySubText || 'No items available.'}
                      </Text>
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  card: {
    width: '100%',
    maxWidth: 310,
    borderRadius: RADIUS.lg,
    backgroundColor: '#141720',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
    paddingVertical: 6,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 18,
    right: 18,
    height: 1,
    zIndex: 2,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.10)',
    marginBottom: 4,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    color: COLORS.ink,
    letterSpacing: -0.1,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  list: {
    paddingHorizontal: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md - 2,
  },
  itemIcon: {
    width: 24,
    marginRight: 8,
  },
  itemLabel: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 14.5,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
    marginVertical: 5,
    marginHorizontal: 10,
  },
  subWrap: {
    marginLeft: 26,
    marginRight: 6,
    marginTop: 2,
    marginBottom: 6,
    paddingLeft: 10,
    borderLeftWidth: 2,
  },
  subItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: RADIUS.sm,
  },
  subIcon: {
    marginRight: 8,
  },
  subLabel: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  subMeta: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
    marginLeft: 8,
  },
  subEmpty: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkDim,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
});
