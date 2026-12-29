import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppSettings,
  ArtworkStyle,
  PlayerThemeId,
  SLEEP_PRESETS,
  SleepPreset,
} from '../types/audio';
import { COLORS, FONTS, PLAYER_THEMES, RADIUS, SPACING } from '../theme/tokens';
import { DayNightSwitch } from '../components/DayNightSwitch';
import { GlassPressable } from '../components/GlassPressable';

interface SettingsScreenProps {
  settings: AppSettings;
  sleepPreset: SleepPreset;
  sleepMinutesLeft: number;
  favoritesCount: number;
  recentsCount: number;
  importedCount: number;
  bottomPadding: number;
  reduceMotion?: boolean;
  onSelectSleep: (preset: SleepPreset) => void;
  onSelectTheme: (theme: PlayerThemeId) => void;
  onSelectArtworkStyle: (style: ArtworkStyle) => void;
  onToggleDaylightMood: (daylight: boolean) => void;
  onToggleHideShort: (next: boolean) => void;
  onToggleAutoReconnect: (next: boolean) => void;
  onClearCache: () => void;
  onClearRecents: () => void;
  onClearFavorites: () => void;
  onRescanMusic: () => void;
  onExportBackup?: () => void;
  onRestoreBackup?: (rawJson: string) => boolean;
}

export function SettingsScreen({
  settings,
  sleepPreset,
  sleepMinutesLeft,
  favoritesCount,
  recentsCount,
  importedCount,
  bottomPadding,
  reduceMotion = false,
  onSelectSleep,
  onSelectTheme,
  onSelectArtworkStyle,
  onToggleDaylightMood,
  onToggleHideShort,
  onToggleAutoReconnect,
  onClearCache,
  onClearRecents,
  onClearFavorites,
  onRescanMusic,
  onExportBackup,
  onRestoreBackup,
}: SettingsScreenProps) {
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreText, setRestoreText] = useState('');

  const handleApplyRestore = () => {
    const ok = onRestoreBackup?.(restoreText.trim()) ?? false;
    if (ok) {
      setRestoreText('');
      setRestoreOpen(false);
    }
  };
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

      {/* Appearance & Live Theme */}
      <Text style={styles.sectionLabel}>APPEARANCE &amp; THEME</Text>
      <View style={styles.group}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.rowTitle}>Sky Mood (Night / Day)</Text>
            <Text style={styles.rowDesc}>
              {settings.daylightMood
                ? 'Slate daylight sky active.'
                : 'OLED night backdrop active.'}
            </Text>
          </View>
          <DayNightSwitch
            isNight={!settings.daylightMood}
            onToggle={(isNight) => onToggleDaylightMood(!isNight)}
            reduceMotion={reduceMotion}
          />
        </View>

        <View style={styles.divider} />

        <Text style={[styles.rowTitle, { marginBottom: 10 }]}>Player Theme</Text>
        <View style={styles.wrapRow}>
          {PLAYER_THEMES.map((t) => {
            const active = settings.playerTheme === t.id;
            return (
              <GlassPressable
                key={t.id}
                haptic
                scaleTo={0.94}
                onPress={() => onSelectTheme(t.id)}
                style={[
                  styles.themeChip,
                  active ? { borderColor: t.accent, backgroundColor: `${t.accent}22` } : null,
                ]}
              >
                <View style={[styles.themeDot, { backgroundColor: t.accent }]} />
                <Text style={[styles.themeChipText, active ? { color: t.accent } : null]}>
                  {t.label}
                </Text>
              </GlassPressable>
            );
          })}
        </View>

        <View style={styles.divider} />

        <Text style={[styles.rowTitle, { marginBottom: 10 }]}>Now Playing Artwork Style</Text>
        <View style={styles.pillRow}>
          {(['cover', 'vinyl', 'cassette'] as const).map((mode) => {
            const active = settings.artworkStyle === mode;
            return (
              <GlassPressable
                key={mode}
                haptic
                scaleTo={0.94}
                onPress={() => onSelectArtworkStyle(mode)}
                containerStyle={{ flex: 1 }}
                style={[styles.sleepPill, active ? styles.sleepPillActive : null]}
              >
                <Text style={[styles.sleepPillText, active ? styles.sleepPillTextActive : null]}>
                  {mode === 'cover' ? 'Cover' : mode === 'vinyl' ? 'Vinyl' : 'Cassette'}
                </Text>
              </GlassPressable>
            );
          })}
        </View>
      </View>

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

        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.rowTitle}>Hide Short Clips (&lt;30s)</Text>
            <Text style={styles.rowDesc}>
              Keeps notification sounds and short clips out of Music.
            </Text>
          </View>
          <Switch
            value={settings.hideShortClips}
            onValueChange={onToggleHideShort}
            trackColor={{ false: '#2C2C32', true: 'rgba(245, 245, 247, 0.35)' }}
            thumbColor={settings.hideShortClips ? COLORS.primary : COLORS.inkMuted}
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

        <View style={styles.divider} />

        <GlassPressable haptic onPress={onExportBackup} style={styles.actionRow}>
          <Text style={styles.actionText}>Export Library Backup (JSON)</Text>
          <Ionicons name="share-outline" size={17} color={COLORS.inkDim} />
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable haptic onPress={() => setRestoreOpen(true)} style={styles.actionRow}>
          <Text style={styles.actionText}>Restore Backup (Paste JSON)</Text>
          <Ionicons name="download-outline" size={17} color={COLORS.inkDim} />
        </GlassPressable>
      </View>

      <Modal visible={restoreOpen} transparent animationType="fade" onRequestClose={() => setRestoreOpen(false)}>
        <View style={styles.modalScrim}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Restore Backup JSON</Text>
            <TextInput
              value={restoreText}
              onChangeText={setRestoreText}
              placeholder='Paste exported JSON here...'
              placeholderTextColor={COLORS.inkDim}
              multiline
              style={styles.modalArea}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <GlassPressable haptic onPress={() => setRestoreOpen(false)} style={styles.modalGhost}>
                <Text style={styles.modalGhostText}>Cancel</Text>
              </GlassPressable>
              <GlassPressable haptic onPress={handleApplyRestore} style={styles.modalPrimary}>
                <Text style={styles.modalPrimaryText}>Restore</Text>
              </GlassPressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* About */}
      <Text style={styles.sectionLabel}>ABOUT</Text>
      <View style={styles.group}>
        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Rudra Radio &amp; Music</Text>
          <Text style={styles.valueMuted}>1.2.0</Text>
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
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  themeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: '#222228',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  themeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  themeChipText: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.ink,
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
  modalScrim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  modalCard: {
    borderRadius: RADIUS.lg,
    backgroundColor: '#17171C',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: SPACING.lg,
    gap: 10,
  },
  modalTitle: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.ink,
  },
  modalArea: {
    minHeight: 130,
    maxHeight: 220,
    backgroundColor: '#0E0E12',
    borderRadius: RADIUS.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    color: COLORS.ink,
    fontFamily: FONTS.mono,
    fontSize: 11.5,
    padding: 10,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalGhost: {
    minHeight: 38,
    paddingHorizontal: 14,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
  },
  modalGhostText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.ink,
  },
  modalPrimary: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
  },
  modalPrimaryText: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: COLORS.obsidian,
  },
});
