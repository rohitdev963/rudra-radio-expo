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
export function BottomTabBar({ activeTab, onSelect, favoritesCount }: BottomTabBarProps) {
  return (
    <View style={styles.bar}>
      {TABS.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <GlassPressable
            key={tab.id}
            haptic
            scaleTo={0.94}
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
                size={22}
                color={active ? COLORS.primary : COLORS.inkDim}
              />
              {tab.id === 'favorites' && favoritesCount > 0 ? (
                <View style={styles.dotBadge} />
              ) : null}
            </View>
            <Text style={[styles.label, active ? styles.labelActive : null]}>
              {tab.label}
            </Text>
          </GlassPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: COLORS.obsidian,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.hairline,
    paddingTop: 8,
    paddingBottom: 10,
    paddingHorizontal: 6,
  },
  tabWrap: {
    flex: 1,
  },
  tabBtn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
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
