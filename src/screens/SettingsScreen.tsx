import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import {
  AppSettings,
  ArtworkStyle,
  PlayerThemeId,
  SLEEP_PRESETS,
  SleepPreset,
} from '../types/audio';
import { COLORS, FONTS, getThemeConfig, PLAYER_THEMES, RADIUS, SPACING } from '../theme/tokens';
import { isSafeLocalAudioUri } from '../services/security';
import { DayNightSwitch } from '../components/DayNightSwitch';
import { EqualizerPanel } from '../components/EqualizerPanel';
import { GlassAccordion } from '../components/GlassAccordion';
import { GlassDialog } from '../components/GlassDialog';
import { GlassPressable } from '../components/GlassPressable';
import { GlassSlideToConfirm } from '../components/GlassSlideToConfirm';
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
  stopAfterTrack?: boolean;
  favoritesCount: number;
  recentsCount: number;
  importedCount: number;
  bottomPadding: number;
  accent?: string;
  reduceMotion?: boolean;
  onSelectSleep: (preset: SleepPreset) => void;
  onToggleStopAfterTrack?: (next: boolean) => void;
  onSelectTheme: (theme: PlayerThemeId) => void;
  onSelectArtworkStyle: (style: ArtworkStyle) => void;
  onToggleDaylightMood: (daylight: boolean) => void;
  onToggleHideShort: (next: boolean) => void;
  onToggleAutoReconnect: (next: boolean) => void;
  onToggleHaptics?: (next: boolean) => void;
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
  stopAfterTrack = false,
  favoritesCount,
  recentsCount,
  importedCount,
  bottomPadding,
  accent = COLORS.primary,
  reduceMotion = false,
  onSelectSleep,
  onToggleStopAfterTrack,
  onSelectTheme,
  onSelectArtworkStyle,
  onToggleDaylightMood,
  onToggleHideShort,
  onToggleAutoReconnect,
  onToggleHaptics,
  onClearCache,
  onClearRecents,
  onClearFavorites,
  onRescanMusic,
  onExportBackup,
  onRestoreBackup,
}: SettingsScreenProps) {
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const [confirmKind, setConfirmKind] = useState<'recents' | 'favorites' | null>(null);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    appearance: true,
    sleep: true,
    equalizer: false,
    playback: false,
    storage: false,
    about: false,
  });
  const [eqSummary, setEqSummary] = useState('OFF · Hardware DSP');

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleApplyRestore = () => {
    const ok = onRestoreBackup?.(restoreText.trim()) ?? false;
    if (ok) {
      setRestoreText('');
      setRestoreOpen(false);
    }
  };

  const handlePickBackupFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain'],
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const asset = res.assets[0];
      if (!isSafeLocalAudioUri(asset.uri)) {
        Alert.alert('Invalid File', 'Please choose a local JSON backup file.');
        return;
      }
      if (asset.size && asset.size > 512_000) {
        Alert.alert('File Too Large', 'Backup JSON files must be smaller than 500 KB.');
        return;
      }
      const resp = await fetch(asset.uri);
      const text = await resp.text();
      const ok = onRestoreBackup?.(text.trim()) ?? false;
      if (ok) {
        setRestoreText('');
        setRestoreOpen(false);
      }
    } catch {
      Alert.alert('Import Failed', 'Could not read the selected JSON file. You can paste its contents below instead.');
    }
  };

  const themeLabel = getThemeConfig(settings.playerTheme).label;
  const artLabel =
    settings.artworkStyle === 'cover' ? 'Cover' : settings.artworkStyle === 'vinyl' ? 'Vinyl' : 'Cassette';
  const sleepSummary =
    sleepMinutesLeft > 0
      ? `${sleepMinutesLeft} min left`
      : stopAfterTrack
        ? 'End of track'
        : 'Off';

  return (
    <ScrollView
      contentContainerStyle={[styles.container, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.pageTitle}>Settings</Text>

      {/* Appearance & Live Theme */}
      <GlassAccordion
        title="Appearance & theme"
        summary={`${themeLabel} · ${artLabel} · ${settings.daylightMood ? 'Day' : 'Night'}`}
        icon="color-palette-outline"
        accent={accent}
        expanded={Boolean(openSections.appearance)}
        reduceMotion={reduceMotion}
        onToggle={() => toggleSection('appearance')}
      >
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
      </GlassAccordion>

      {/* Sleep Timer */}
      <GlassAccordion
        title="Sleep timer"
        summary={sleepSummary}
        icon="moon-outline"
        accent={COLORS.liveCoral}
        expanded={Boolean(openSections.sleep)}
        reduceMotion={reduceMotion}
        onToggle={() => toggleSection('sleep')}
      >
        <View style={styles.groupHeaderRow}>
          <Text style={styles.rowTitle}>Auto-Pause</Text>
          <Text
            style={[
              styles.valueMuted,
              sleepMinutesLeft > 0 || stopAfterTrack ? { color: COLORS.liveCoral } : null,
            ]}
          >
            {sleepSummary}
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
            const active = preset === sleepPreset && !stopAfterTrack;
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
          {onToggleStopAfterTrack ? (
            <GlassPressable
              haptic
              hitSlop={4}
              scaleTo={0.94}
              onPress={() => onToggleStopAfterTrack(!stopAfterTrack)}
              containerStyle={{ flex: 1 }}
              style={[styles.sleepPill, stopAfterTrack ? { backgroundColor: COLORS.liveCoral } : null]}
              accessibilityRole="button"
              accessibilityState={{ selected: stopAfterTrack }}
              accessibilityLabel="Pause at end of current track"
            >
              <Text style={[styles.sleepPillText, stopAfterTrack ? styles.sleepPillTextActive : null]}>
                End
              </Text>
            </GlassPressable>
          ) : null}
        </View>
      </GlassAccordion>

      {/* Equalizer & Bass Boost (native Android hardware DSP) */}
      <GlassAccordion
        title="Equalizer & bass"
        summary={eqSummary}
        icon="pulse-outline"
        accent={accent}
        expanded={Boolean(openSections.equalizer)}
        reduceMotion={reduceMotion}
        onToggle={() => toggleSection('equalizer')}
      >
        <EqualizerPanel
          accent={accent}
          reduceMotion={reduceMotion}
          onStateChange={(enabled, label) => {
            setEqSummary(enabled ? `ON · ${label}` : `OFF · ${label}`);
          }}
        />
      </GlassAccordion>

      {/* Playback */}
      <GlassAccordion
        title="Playback"
        summary={`Reconnect ${settings.autoReconnect ? 'ON' : 'OFF'} · Haptics ${settings.hapticsEnabled ? 'ON' : 'OFF'}`}
        icon="options-outline"
        accent={accent}
        expanded={Boolean(openSections.playback)}
        reduceMotion={reduceMotion}
        onToggle={() => toggleSection('playback')}
      >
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

        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: SPACING.md }}>
            <Text style={styles.rowTitle}>Touch Haptics</Text>
            <Text style={styles.rowDesc}>
              Subtle vibration feedback on buttons, dials, and switches.
            </Text>
          </View>
          <PixelCoinSwitch
            value={settings.hapticsEnabled}
            onValueChange={(next) => onToggleHaptics?.(next)}
            onColor={accent}
            accessibilityLabel="Toggle touch haptic feedback"
            reduceMotion={reduceMotion}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.infoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Widgets &amp; Quick Tile</Text>
            <Text style={styles.rowDesc}>
              Add the 4×2 Vinyl Player or 4×1 Compact Bar on your home screen, or add the Rudra Radio Quick Settings tile.
            </Text>
          </View>
          <Ionicons name="grid-outline" size={19} color={COLORS.inkMuted} />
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
      </GlassAccordion>

      {/* Storage */}
      <GlassAccordion
        title="Library & storage"
        summary={`${favoritesCount} saved · ${recentsCount} recent · ${importedCount} imported`}
        icon="folder-open-outline"
        accent={accent}
        expanded={Boolean(openSections.storage)}
        reduceMotion={reduceMotion}
        onToggle={() => toggleSection('storage')}
      >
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
          onPress={() => setConfirmKind('recents')}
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
          onPress={() => setConfirmKind('favorites')}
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
          accessibilityLabel="Restore library backup from file or JSON"
        >
          <Text style={styles.actionText}>Restore Backup (File / JSON)</Text>
          <Ionicons name="download-outline" size={17} color={COLORS.inkDim} />
        </GlassPressable>
      </GlassAccordion>

      <GlassDialog
        visible={confirmKind !== null}
        onClose={() => setConfirmKind(null)}
        reduceMotion={reduceMotion}
        accessibilityCloseLabel="Cancel confirmation dialog"
      >
        <Text style={styles.modalTitle}>
          {confirmKind === 'favorites' ? 'Clear Saved Stations' : 'Clear Listening History'}
        </Text>
        <Text style={styles.rowDesc}>
          {confirmKind === 'favorites'
            ? `Slide below to remove all ${favoritesCount} saved stations.`
            : 'Slide below to remove all recently played stations and songs.'}
        </Text>
        <GlassSlideToConfirm
          key={confirmKind ?? 'none'}
          label={confirmKind === 'favorites' ? 'Slide to clear saved' : 'Slide to clear history'}
          confirmColor={COLORS.danger}
          reduceMotion={reduceMotion}
          onConfirm={() => {
            const k = confirmKind;
            setConfirmKind(null);
            if (k === 'favorites') onClearFavorites();
            else if (k === 'recents') onClearRecents();
          }}
        />
        <GlassPressable
          haptic
          hitSlop={4}
          onPress={() => setConfirmKind(null)}
          style={[styles.modalGhost, { alignSelf: 'flex-end' }]}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
        >
          <Text style={styles.modalGhostText}>Cancel</Text>
        </GlassPressable>
      </GlassDialog>

      <GlassDialog
        visible={restoreOpen}
        onClose={() => setRestoreOpen(false)}
        reduceMotion={reduceMotion}
        accessibilityCloseLabel="Close restore backup dialog"
      >
        <Text style={styles.modalTitle}>Restore Backup JSON</Text>
        <GlassPressable
          haptic
          onPress={() => void handlePickBackupFile()}
          style={styles.pickFileBtn}
          accessibilityRole="button"
          accessibilityLabel="Pick JSON backup file"
        >
          <Ionicons name="document-text-outline" size={18} color={accent} />
          <Text style={[styles.pickFileText, { color: accent }]}>
            Pick .json Backup File
          </Text>
        </GlassPressable>
        <TextInput
          value={restoreText}
          onChangeText={setRestoreText}
          placeholder='Or paste exported JSON here...'
          placeholderTextColor={COLORS.inkDim}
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
      </GlassDialog>

      {/* About */}
      <GlassAccordion
        title="About"
        summary="Rudra Radio & Music · 1.3.0"
        icon="information-circle-outline"
        accent={accent}
        expanded={Boolean(openSections.about)}
        reduceMotion={reduceMotion}
        onToggle={() => toggleSection('about')}
      >
        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Rudra Radio &amp; Music</Text>
          <Text style={styles.valueMuted}>1.3.0</Text>
        </View>
        <View style={styles.divider} />
        <Text style={styles.creditLine}>
          Directory powered by Radio-Browser. Fonts: Plus Jakarta Sans, Outfit, and JetBrains Mono (SIL OFL 1.1).
        </Text>
      </GlassAccordion>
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
  pickFileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 42,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  pickFileText: {
    fontFamily: FONTS.heading,
    fontSize: 13,
  },
});
