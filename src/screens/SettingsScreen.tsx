import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppSettings, SLEEP_PRESETS, SleepPreset } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from '../components/GlassPressable';

interface SettingsScreenProps {
  settings: AppSettings;
  sleepPreset: SleepPreset;
  sleepMinutesLeft: number;
  favoritesCount: number;
  recentsCount: number;
  importedCount: number;
  bottomPadding: number;
  onSelectSleep: (preset: SleepPreset) => void;
  onToggleAutoReconnect: (next: boolean) => void;
  onClearCache: () => void;
  onClearRecents: () => void;
  onClearFavorites: () => void;
  onRescanMusic: () => void;
}

export function SettingsScreen({
  settings,
  sleepPreset,
  sleepMinutesLeft,
  favoritesCount,
  recentsCount,
  importedCount,
  bottomPadding,
  onSelectSleep,
  onToggleAutoReconnect,
  onClearCache,
  onClearRecents,
  onClearFavorites,
  onRescanMusic,
}: SettingsScreenProps) {
  const confirmClearFavorites = () => {
    Alert.alert('Clear Saved Stations', `Remove all ${favoritesCount} saved stations?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove All', style: 'destructive', onPress: onClearFavorites },
    ]);
  };

  const confirmClearRecents = () => {
    Alert.alert('Clear History', 'Remove all recently played stations and songs?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: onClearRecents },
    ]);
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>Settings</Text>

      {/* Sleep Timer */}
      <Text style={styles.sectionLabel}>SLEEP TIMER</Text>
      <View style={styles.group}>
        <View style={styles.groupHeaderRow}>
          <Text style={styles.rowTitle}>Auto-Pause</Text>
          <Text style={[styles.valueMuted, sleepMinutesLeft > 0 ? { color: COLORS.liveCoral } : null]}>
            {sleepMinutesLeft > 0 ? `${sleepMinutesLeft} min left` : 'Off'}
          </Text>
        </View>
        <View style={styles.pillRow}>
          {SLEEP_PRESETS.map((preset) => {
            const active = preset === sleepPreset;
            return (
              <GlassPressable
                key={preset}
                haptic
                scaleTo={0.94}
                onPress={() => onSelectSleep(preset)}
                containerStyle={{ flex: 1 }}
                style={[styles.sleepPill, active ? styles.sleepPillActive : null]}
              >
                <Text style={[styles.sleepPillText, active ? styles.sleepPillTextActive : null]}>
                  {preset === 0 ? 'Off' : `${preset}m`}
                </Text>
              </GlassPressable>
            );
          })}
        </View>
      </View>

      {/* Playback */}
      <Text style={styles.sectionLabel}>PLAYBACK</Text>
      <View style={styles.group}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.rowTitle}>Auto-Reconnect</Text>
            <Text style={styles.rowDesc}>
              Retry once if a live stream drops unexpectedly.
            </Text>
          </View>
          <Switch
            value={settings.autoReconnect}
            onValueChange={onToggleAutoReconnect}
            trackColor={{ false: '#2C2C32', true: 'rgba(245, 245, 247, 0.35)' }}
            thumbColor={settings.autoReconnect ? COLORS.primary : COLORS.inkMuted}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Stream Privacy</Text>
            <Text style={styles.rowDesc}>
              Connections require HTTPS. Private, loopback, link-local, CGNAT, and credentialed URLs are blocked automatically.
            </Text>
          </View>
          <Ionicons name="shield-checkmark-outline" size={19} color={COLORS.inkMuted} />
        </View>
      </View>

      {/* Storage */}
      <Text style={styles.sectionLabel}>LIBRARY &amp; STORAGE</Text>
      <View style={styles.group}>
        <GlassPressable haptic onPress={onRescanMusic} style={styles.actionRow}>
          <Text style={styles.actionText}>Rescan Device Music</Text>
          <Text style={styles.valueMuted}>{importedCount} imported</Text>
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable haptic onPress={onClearCache} style={styles.actionRow}>
          <Text style={styles.actionText}>Clear Station Cache</Text>
          <Ionicons name="chevron-forward" size={17} color={COLORS.inkDim} />
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable haptic onPress={confirmClearRecents} style={styles.actionRow}>
          <Text style={styles.actionText}>Clear Listening History</Text>
          <Text style={styles.valueMuted}>{recentsCount}</Text>
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable haptic onPress={confirmClearFavorites} style={styles.actionRow}>
          <Text style={[styles.actionText, { color: COLORS.danger }]}>Clear Saved Stations</Text>
          <Text style={styles.valueMuted}>{favoritesCount}</Text>
        </GlassPressable>
      </View>

      {/* About */}
      <Text style={styles.sectionLabel}>ABOUT</Text>
      <View style={styles.group}>
        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Rudra Radio &amp; Music</Text>
          <Text style={styles.valueMuted}>1.1.2</Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.creditLine}>
          Directory powered by Radio-Browser. Fonts: Plus Jakarta Sans, Outfit, and JetBrains Mono (SIL OFL 1.1).
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 12,
  },
  pageTitle: {
    fontFamily: FONTS.heading,
    fontSize: 31,
    letterSpacing: -0.7,
    color: COLORS.ink,
    lineHeight: 36,
    marginBottom: SPACING.lg,
  },
  sectionLabel: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    letterSpacing: 0.7,
    color: COLORS.inkDim,
    marginBottom: 8,
    marginLeft: 6,
  },
  group: {
    backgroundColor: COLORS.obsidianElevated,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.xl,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  rowTitle: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    color: COLORS.ink,
  },
  rowDesc: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    lineHeight: 17.5,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  valueMuted: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6,
  },
  sleepPill: {
    minHeight: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: '#222228',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sleepPillActive: {
    backgroundColor: COLORS.primary,
  },
  sleepPillText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  sleepPillTextActive: {
    fontFamily: FONTS.heading,
    color: COLORS.obsidian,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 4,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.hairline,
    marginVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  actionText: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.ink,
  },
  creditLine: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.inkMuted,
    paddingTop: 2,
  },
});
