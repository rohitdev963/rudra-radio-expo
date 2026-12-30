import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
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
import { PixelCoinSwitch } from '../components/PixelCoinSwitch';
import { RotaryWheelOption, RotaryWheelSelector } from '../components/RotaryWheelSelector';
import { SlidingSegment } from '../components/SlidingSegment';

const SLEEP_DIAL_OPTIONS: readonly RotaryWheelOption<SleepPreset>[] = [
  { id: 0, num: '00', label: 'OFF' },
  { id: 15, num: '01', label: '15 MIN' },
  { id: 30, num: '02', label: '30 MIN' },
  { id: 45, num: '03', label: '45 MIN' },
  { id: 60, num: '04', label: '60 MIN' },
];

interface SettingsScreenProps {
  settings: AppSettings;
  sleepPreset: SleepPreset;
  sleepMinutesLeft: number;
  favoritesCount: number;
  recentsCount: number;
  importedCount: number;
  bottomPadding: number;
  accent?: string;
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

export const SettingsScreen = React.memo(function SettingsScreen({
  settings,
  sleepPreset,
  sleepMinutesLeft,
  favoritesCount,
  recentsCount,
  importedCount,
  bottomPadding,
  accent = COLORS.primary,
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
      <Text style={styles.sectionLabel}>Appearance &amp; theme</Text>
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
                hitSlop={4}
                scaleTo={0.94}
                onPress={() => onSelectTheme(t.id)}
                style={[
                  styles.themeChip,
                  active ? { borderColor: t.accent, backgroundColor: `${t.accent}22` } : null,
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Select ${t.label} theme`}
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
        <SlidingSegment<ArtworkStyle>
          options={[
            { id: 'cover', label: 'Cover', metal: 'silver', accessibilityLabel: 'Default artwork style Cover' },
            { id: 'vinyl', label: 'Vinyl', metal: 'gold', accessibilityLabel: 'Default artwork style Vinyl' },
            { id: 'cassette', label: 'Cassette', metal: 'platinum', accessibilityLabel: 'Default artwork style Cassette' },
          ]}
          value={settings.artworkStyle}
          onChange={onSelectArtworkStyle}
          accent={accent}
          reduceMotion={reduceMotion}
        />
      </View>

      {/* Sleep Timer */}
      <Text style={styles.sectionLabel}>Sleep timer</Text>
      <View style={styles.group}>
        <View style={styles.groupHeaderRow}>
          <Text style={styles.rowTitle}>Auto-Pause</Text>
          <Text style={[styles.valueMuted, sleepMinutesLeft > 0 ? { color: COLORS.liveCoral } : null]}>
            {sleepMinutesLeft > 0 ? `${sleepMinutesLeft} min left` : 'Off'}
          </Text>
        </View>
        <RotaryWheelSelector<SleepPreset>
          options={SLEEP_DIAL_OPTIONS}
          value={sleepPreset}
          onChange={onSelectSleep}
          accent={COLORS.liveCoral}
          reduceMotion={reduceMotion}
          accessibilityLabel="Sleep timer dial"
        />
        <View style={[styles.pillRow, { marginTop: 10 }]}>
          {SLEEP_PRESETS.map((preset) => {
            const active = preset === sleepPreset;
            return (
              <GlassPressable
                key={preset}
                haptic
                hitSlop={4}
                scaleTo={0.94}
                onPress={() => onSelectSleep(preset)}
                containerStyle={{ flex: 1 }}
                style={[styles.sleepPill, active ? { backgroundColor: accent } : null]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={preset === 0 ? 'Turn sleep timer off' : `Set sleep timer to ${preset} minutes`}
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
      <Text style={styles.sectionLabel}>Playback</Text>
      <View style={styles.group}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.rowTitle}>Auto-Reconnect</Text>
            <Text style={styles.rowDesc}>
              Retry once if a live stream drops unexpectedly.
            </Text>
          </View>
          <PixelCoinSwitch
            value={settings.autoReconnect}
            onValueChange={onToggleAutoReconnect}
            onColor={accent}
            accessibilityLabel="Toggle auto-reconnect for live streams"
            reduceMotion={reduceMotion}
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
          <PixelCoinSwitch
            value={settings.hideShortClips}
            onValueChange={onToggleHideShort}
            onColor={accent}
            accessibilityLabel="Toggle hiding audio clips shorter than 30 seconds"
            reduceMotion={reduceMotion}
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
      <Text style={styles.sectionLabel}>Library &amp; storage</Text>
      <View style={styles.group}>
        <GlassPressable
          haptic
          onPress={onRescanMusic}
          style={styles.actionRow}
          accessibilityRole="button"
          accessibilityLabel="Rescan device music"
        >
          <Text style={styles.actionText}>Rescan Device Music</Text>
          <Text style={styles.valueMuted}>{importedCount} imported</Text>
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable
          haptic
          onPress={onClearCache}
          style={styles.actionRow}
          accessibilityRole="button"
          accessibilityLabel="Clear station cache"
        >
          <Text style={styles.actionText}>Clear Station Cache</Text>
          <Ionicons name="chevron-forward" size={17} color={COLORS.inkDim} />
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable
          haptic
          onPress={confirmClearRecents}
          style={styles.actionRow}
          accessibilityRole="button"
          accessibilityLabel="Clear listening history"
        >
          <Text style={styles.actionText}>Clear Listening History</Text>
          <Text style={styles.valueMuted}>{recentsCount}</Text>
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable
          haptic
          onPress={confirmClearFavorites}
          style={styles.actionRow}
          accessibilityRole="button"
          accessibilityLabel="Clear saved stations"
        >
          <Text style={[styles.actionText, { color: COLORS.danger }]}>Clear Saved Stations</Text>
          <Text style={styles.valueMuted}>{favoritesCount}</Text>
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable
          haptic
          onPress={onExportBackup}
          style={styles.actionRow}
          accessibilityRole="button"
          accessibilityLabel="Export library backup as JSON"
        >
          <Text style={styles.actionText}>Export Library Backup (JSON)</Text>
          <Ionicons name="share-outline" size={17} color={COLORS.inkDim} />
        </GlassPressable>

        <View style={styles.divider} />

        <GlassPressable
          haptic
          onPress={() => setRestoreOpen(true)}
          style={styles.actionRow}
          accessibilityRole="button"
          accessibilityLabel="Restore library backup from JSON"
        >
          <Text style={styles.actionText}>Restore Backup (Paste JSON)</Text>
          <Ionicons name="download-outline" size={17} color={COLORS.inkDim} />
        </GlassPressable>
      </View>

      <Modal visible={restoreOpen} transparent animationType="fade" onRequestClose={() => setRestoreOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalScrim}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setRestoreOpen(false)}
            accessibilityRole="button"
            accessibilityLabel="Close restore backup dialog"
          />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Restore Backup JSON</Text>
            <TextInput
              value={restoreText}
              onChangeText={setRestoreText}
              placeholder='Paste exported JSON here...'
              placeholderTextColor={COLORS.inkDim}
              autoFocus
              accessibilityLabel="Backup JSON input"
              multiline
              style={styles.modalArea}
              textAlignVertical="top"
            />
            <View style={styles.modalActions}>
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={() => setRestoreOpen(false)}
                style={styles.modalGhost}
                accessibilityRole="button"
                accessibilityLabel="Cancel restoring backup"
              >
                <Text style={styles.modalGhostText}>Cancel</Text>
              </GlassPressable>
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={handleApplyRestore}
                style={[styles.modalPrimary, { backgroundColor: accent }]}
                accessibilityRole="button"
                accessibilityLabel="Restore backup now"
              >
                <Text style={styles.modalPrimaryText}>Restore</Text>
              </GlassPressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* About */}
      <Text style={styles.sectionLabel}>About</Text>
      <View style={styles.group}>
        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Rudra Radio &amp; Music</Text>
          <Text style={styles.valueMuted}>1.2.1</Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.creditLine}>
          Directory powered by Radio-Browser. Fonts: Plus Jakarta Sans, Outfit, and JetBrains Mono (SIL OFL 1.1).
        </Text>
      </View>
    </ScrollView>
  );
});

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
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    letterSpacing: 0.15,
    color: COLORS.inkMuted,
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
    minHeight: 40,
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
    minHeight: 46,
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
    fontSize: 12,
    padding: 10,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalGhost: {
    minHeight: 42,
    paddingHorizontal: 16,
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
    minHeight: 42,
    paddingHorizontal: 18,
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
