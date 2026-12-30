import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { TabId } from '../types/audio';
import { COLORS, FONTS } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';

interface BottomTabBarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  favoritesCount: number;
  accent?: string;
  reduceMotion?: boolean;
}

const TABS: readonly {
  id: TabId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  { id: 'radio', label: 'Radio', icon: 'radio-outline', activeIcon: 'radio' },
  { id: 'music', label: 'Music', icon: 'musical-notes-outline', activeIcon: 'musical-notes' },
  { id: 'favorites', label: 'Library', icon: 'heart-outline', activeIcon: 'heart' },
  { id: 'settings', label: 'Settings', icon: 'options-outline', activeIcon: 'options' },
];

const BAR_PAD = 6;

/**
 * Floating dark specular glass tab bar with a damped travelling pill lens
 * (inspired by liquid-glass GlassTabBar — zero backdrop blur overhead on Android).
 */
export const BottomTabBar = React.memo(function BottomTabBar({
  activeTab,
  onSelect,
  favoritesCount,
  accent = COLORS.primary,
  reduceMotion = false,
}: BottomTabBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const activeIndex = Math.max(0, TABS.findIndex((t) => t.id === activeTab));
  const translateX = useRef(new Animated.Value(0)).current;
  const hasMeasuredRef = useRef(false);

  const slotW = barWidth > 0 ? (barWidth - BAR_PAD * 2) / TABS.length : 0;

  useEffect(() => {
    if (slotW <= 0) return;
    const target = activeIndex * slotW;
    if (!hasMeasuredRef.current || reduceMotion) {
      hasMeasuredRef.current = true;
      translateX.setValue(target);
      return;
    }
    Animated.spring(translateX, {
      toValue: target,
      tension: 260,
      friction: 26,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, slotW, reduceMotion, translateX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - barWidth) > 0.5) {
      setBarWidth(w);
    }
  };

  const isDefaultWhite = accent.toLowerCase() === COLORS.primary.toLowerCase();

  return (
    <View style={styles.outer}>
      <View onLayout={handleLayout} style={styles.bar}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(36, 36, 44, 0.94)', 'rgba(17, 17, 21, 0.97)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* Crisp specular top rim light */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRim}
        />

        {slotW > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.lens,
              {
                width: slotW,
                borderColor: isDefaultWhite ? 'rgba(255,255,255,0.18)' : `${accent}52`,
                transform: [{ translateX }],
              },
            ]}
          >
            <LinearGradient
              colors={
                isDefaultWhite
                  ? ['rgba(255,255,255,0.13)', 'rgba(255,255,255,0.04)']
                  : [`${accent}26`, `${accent}0D`]
              }
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.40)', 'rgba(255,255,255,0)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.lensTopRim}
            />
          </Animated.View>
        ) : null}

        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <GlassPressable
              key={tab.id}
              haptic
              scaleTo={0.93}
              onPress={() => onSelect(tab.id)}
              containerStyle={styles.tabWrap}
              style={styles.tabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <View style={styles.iconBox}>
                <Ionicons
                  name={active ? tab.activeIcon : tab.icon}
                  size={21}
                  color={active ? accent : COLORS.inkDim}
                />
                {tab.id === 'favorites' && favoritesCount > 0 ? (
                  <View style={styles.dotBadge} />
                ) : null}
              </View>
              <Text style={[styles.label, active ? { color: accent, fontFamily: FONTS.heading } : null]}>
                {tab.label}
              </Text>
            </GlassPressable>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 10,
    backgroundColor: 'transparent',
  },
  bar: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: 'rgba(20, 20, 24, 0.96)',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingVertical: 5,
    paddingHorizontal: BAR_PAD,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 14,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    zIndex: 2,
  },
  lens: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: BAR_PAD,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  lensTopRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
  },
  tabWrap: {
    flex: 1,
    zIndex: 1,
  },
  tabBtn: {
    minHeight: 48,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  iconBox: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 30,
    height: 26,
  },
  label: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.inkDim,
    letterSpacing: 0.1,
  },
  dotBadge: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.liveCoral,
  },
});
