import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TabId } from '../types/audio';
import { COLORS, FONTS } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';

interface BottomTabBarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  favoritesCount: number;
  accent?: string;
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

/**
 * Minimal Apple Music-style bottom tab bar: flat dark charcoal surface,
 * 0.5px hairline border, active crisp white icon/label vs muted gray.
 */
export function BottomTabBar({
  activeTab,
  onSelect,
  favoritesCount,
  accent = COLORS.primary,
}: BottomTabBarProps) {
  return (
    <View style={styles.outer}>
      <View style={styles.bar}>
        {TABS.map((tab) => {
          const active = tab.id === activeTab;
          return (
            <GlassPressable
              key={tab.id}
              haptic
              scaleTo={0.93}
              onPress={() => onSelect(tab.id)}
              containerStyle={styles.tabWrap}
              style={[
                styles.tabBtn,
                active ? styles.tabBtnActive : null,
              ]}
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
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 10,
    backgroundColor: 'transparent',
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(20, 20, 24, 0.94)',
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingVertical: 5,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 14,
  },
  tabWrap: {
    flex: 1,
  },
  tabBtn: {
    minHeight: 48,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabBtnActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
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
    fontSize: 10.5,
    color: COLORS.inkDim,
    letterSpacing: 0.1,
  },
  labelActive: {
    fontFamily: FONTS.heading,
    color: COLORS.primary,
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
