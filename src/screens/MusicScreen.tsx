import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { AnimatedFaceIcon } from '../components/AnimatedFaceIcon';
import { CurvySearchBar } from '../components/CurvySearchBar';
import { GlassPressable } from '../components/GlassPressable';
import { StationRow } from '../components/StationRow';

type MusicSort = 'az' | 'length' | 'format';

interface MusicScreenProps {
  tracks: AudioItem[];
  importedCount: number;
  hasPermission: boolean;
  scanning: boolean;
  hideShortClips: boolean;
  currentId?: string;
  isPlaying: boolean;
  bottomPadding: number;
  accent?: string;
  reduceMotion?: boolean;
  onRequestPermission: () => void;
  onRescan: () => void;
  onPickFiles: () => void;
  onToggleHideShort: () => void;
  onPlayTrack: (item: AudioItem, list: AudioItem[]) => void;
  onPlayAllShuffle: (list: AudioItem[]) => void;
  onRemoveImported: (id: string) => void;
}

export const MusicScreen = React.memo(function MusicScreen({
  tracks,
  importedCount,
  hasPermission,
  scanning,
  hideShortClips,
  currentId,
  isPlaying,
  bottomPadding,
  accent = COLORS.primary,
  reduceMotion = false,
  onRequestPermission,
  onRescan,
  onPickFiles,
  onToggleHideShort,
  onPlayTrack,
  onPlayAllShuffle,
  onRemoveImported,
}: MusicScreenProps) {
  const [filter, setFilter] = useState('');
  const [sortMode, setSortMode] = useState<MusicSort>('az');

  const hiddenShortCount = useMemo(
    () => tracks.filter((t) => t.durationMs && t.durationMs > 0 && t.durationMs < 30_000).length,
    [tracks]
  );

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    let list = tracks.filter((t) => {
      if (hideShortClips && t.durationMs && t.durationMs > 0 && t.durationMs < 30_000) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        (t.album && t.album.toLowerCase().includes(q))
      );
    });
    if (sortMode === 'length') {
      list = [...list].sort((a, b) => (b.durationMs ?? 0) - (a.durationMs ?? 0));
    } else if (sortMode === 'format') {
      list = [...list].sort((a, b) => (a.codec ?? '').localeCompare(b.codec ?? '') || a.title.localeCompare(b.title));
    } else {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [tracks, filter, hideShortClips, sortMode]);

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Music</Text>
          <Text style={styles.subtitle}>
            {filtered.length !== tracks.length
              ? `${filtered.length} of ${tracks.length} tracks`
              : `${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'}`}
            {importedCount > 0 ? ` · ${importedCount} imported` : ''}
          </Text>
        </View>
        <GlassPressable
          haptic
          hitSlop={4}
          scaleTo={0.94}
          onPress={onPickFiles}
          style={[styles.addBtn, { backgroundColor: accent }]}
          accessibilityRole="button"
          accessibilityLabel="Add audio files"
        >
          <Ionicons name="add" size={18} color={COLORS.obsidian} />
          <Text style={styles.addBtnText}>Add</Text>
        </GlassPressable>
      </View>

      {!hasPermission ? (
        <View style={styles.permCard}>
          <View style={styles.permIcon}>
            <Ionicons name="musical-notes-outline" size={24} color={accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.permTitle}>Scan device library</Text>
            <Text style={styles.permSub}>
              Allow audio access to list MP3, FLAC, M4A, and OGG files on your phone.
            </Text>
            <View style={styles.permActions}>
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={onRequestPermission}
                style={[styles.permBtn, { backgroundColor: accent }]}
                accessibilityRole="button"
                accessibilityLabel="Allow device audio access"
              >
                <Text style={styles.permBtnText}>Allow Access</Text>
              </GlassPressable>
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={onPickFiles}
                style={styles.permGhostBtn}
                accessibilityRole="button"
                accessibilityLabel="Pick local audio files"
              >
                <Text style={styles.permGhostText}>Pick Files</Text>
              </GlassPressable>
            </View>
          </View>
        </View>
      ) : null}

      {tracks.length > 0 ? (
        <View>
          <View style={styles.searchOuter}>
            <CurvySearchBar
              value={filter}
              placeholder="Filter songs, artists, albums"
              accent={accent}
              onChangeText={setFilter}
              onClear={() => setFilter('')}
              reduceMotion={reduceMotion}
            />
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {([['az', 'A–Z'], ['length', 'Longest'], ['format', 'Format']] as const).map(([key, label]) => {
              const active = sortMode === key;
              return (
                <GlassPressable
                  key={key}
                  haptic
                  hitSlop={4}
                  scaleTo={0.95}
                  onPress={() => setSortMode(key)}
                  style={[styles.filterChip, active ? { backgroundColor: accent } : null]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`Sort tracks by ${label}`}
                >
                  <Text style={[styles.filterChipText, active ? styles.filterChipTextActive : null]}>
                    {label}
                  </Text>
                </GlassPressable>
              );
            })}
            <GlassPressable
              haptic
              hitSlop={4}
              scaleTo={0.95}
              onPress={onToggleHideShort}
              style={[styles.filterChip, hideShortClips ? { backgroundColor: accent } : null]}
              accessibilityRole="button"
              accessibilityState={{ selected: hideShortClips }}
              accessibilityLabel="Hide audio clips shorter than 30 seconds"
            >
              <Text style={[styles.filterChipText, hideShortClips ? styles.filterChipTextActive : null]}>
                {hiddenShortCount > 0 ? `Hide <30s (${hiddenShortCount})` : 'Hide <30s'}
              </Text>
            </GlassPressable>
          </ScrollView>

          <View style={styles.quickRow}>
            <GlassPressable
              haptic
              onPress={() => onPlayTrack(filtered[0] ?? tracks[0], filtered.length ? filtered : tracks)}
              containerStyle={{ flex: 1 }}
              style={[styles.playAllBtn, { backgroundColor: accent }]}
              accessibilityRole="button"
              accessibilityLabel="Play local music tracks"
            >
              <Ionicons name="play" size={16} color={COLORS.obsidian} />
              <Text style={styles.playAllText}>Play</Text>
            </GlassPressable>
            <GlassPressable
              haptic
              onPress={() => onPlayAllShuffle(filtered.length ? filtered : tracks)}
              containerStyle={{ flex: 1 }}
              style={styles.shuffleBtn}
              accessibilityRole="button"
              accessibilityLabel="Shuffle all local music tracks"
            >
              <Ionicons name="shuffle" size={16} color={accent} />
              <Text style={[styles.shuffleText, { color: accent }]}>Shuffle</Text>
            </GlassPressable>
          </View>
        </View>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={listHeader}
      contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={5}
      removeClippedSubviews
      refreshControl={
        <RefreshControl
          refreshing={scanning}
          onRefresh={onRescan}
          tintColor={accent}
          colors={[accent]}
          progressBackgroundColor={COLORS.obsidianElevated}
        />
      }
      renderItem={({ item, index }) => (
        <StationRow
          item={item}
          isCurrent={item.id === currentId}
          isPlaying={item.id === currentId && isPlaying}
          showDivider={index < filtered.length - 1}
          trailingLabel={!item.durationMs && item.codec ? item.codec : undefined}
          accent={accent}
          onPress={() => onPlayTrack(item, filtered)}
          onRemove={item.source === 'picker' ? () => onRemoveImported(item.id) : undefined}
          reduceMotion={reduceMotion}
        />
      )}
      ListEmptyComponent={
        scanning ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={accent} />
            <Text style={styles.stateText}>Scanning audio files…</Text>
          </View>
        ) : (
          <View style={styles.centerState}>
            <AnimatedFaceIcon size={64} color={COLORS.inkDim} reduceMotion={reduceMotion} />
            <Text style={styles.stateTitle}>
              {filter.trim() ? 'No matching tracks' : 'No local music yet'}
            </Text>
            <Text style={styles.stateText}>
              {filter.trim()
                ? 'Try a different keyword.'
                : 'Pull down to rescan or tap Add to pick audio files.'}
            </Text>
          </View>
        )
      }
    />
  );
});

const styles = StyleSheet.create({
  listContent: {
    paddingTop: 8,
  },
  headerBlock: {
    paddingHorizontal: SPACING.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
    marginBottom: SPACING.lg,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 31,
    letterSpacing: -0.7,
    color: COLORS.ink,
    lineHeight: 36,
  },
  subtitle: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
  addBtnText: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.obsidian,
  },
  permCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.obsidianElevated,
    marginBottom: SPACING.lg,
  },
  permIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permTitle: {
    fontFamily: FONTS.heading,
    fontSize: 16,
    color: COLORS.ink,
  },
  permSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.inkMuted,
    marginTop: 3,
    marginBottom: 12,
  },
  permActions: {
    flexDirection: 'row',
    gap: 8,
  },
  permBtn: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permBtnText: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: COLORS.obsidian,
  },
  permGhostBtn: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permGhostText: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.ink,
  },
  searchOuter: {
    marginBottom: SPACING.sm + 2,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingBottom: SPACING.md,
  },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 13,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
  },
  filterChipText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  filterChipTextActive: {
    fontFamily: FONTS.heading,
    color: COLORS.obsidian,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: SPACING.md,
  },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  playAllText: {
    fontFamily: FONTS.heading,
    fontSize: 14.5,
    color: COLORS.obsidian,
  },
  shuffleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
  },
  shuffleText: {
    fontFamily: FONTS.heading,
    fontSize: 14.5,
    color: COLORS.primary,
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    paddingHorizontal: SPACING.xl,
    gap: 10,
  },
  stateTitle: {
    fontFamily: FONTS.heading,
    fontSize: 16,
    color: COLORS.ink,
  },
  stateText: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 19,
  },
});
