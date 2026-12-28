import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from '../components/GlassPressable';
import { StationRow } from '../components/StationRow';

interface MusicScreenProps {
  tracks: AudioItem[];
  importedCount: number;
  hasPermission: boolean;
  scanning: boolean;
  currentId?: string;
  isPlaying: boolean;
  bottomPadding: number;
  reduceMotion?: boolean;
  onRequestPermission: () => void;
  onRescan: () => void;
  onPickFiles: () => void;
  onPlayTrack: (item: AudioItem, list: AudioItem[]) => void;
  onPlayAllShuffle: (list: AudioItem[]) => void;
  onRemoveImported: (id: string) => void;
}

export function MusicScreen({
  tracks,
  importedCount,
  hasPermission,
  scanning,
  currentId,
  isPlaying,
  bottomPadding,
  reduceMotion = false,
  onRequestPermission,
  onRescan,
  onPickFiles,
  onPlayTrack,
  onPlayAllShuffle,
  onRemoveImported,
}: MusicScreenProps) {
  const [filter, setFilter] = useState('');

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.subtitle.toLowerCase().includes(q) ||
        (t.album && t.album.toLowerCase().includes(q))
    );
  }, [tracks, filter]);

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Music</Text>
          <Text style={styles.subtitle}>
            {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
            {importedCount > 0 ? ` · ${importedCount} imported` : ''}
          </Text>
        </View>
        <GlassPressable
          haptic
          scaleTo={0.94}
          onPress={onPickFiles}
          style={styles.addBtn}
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
            <Ionicons name="musical-notes-outline" size={24} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.permTitle}>Scan device library</Text>
            <Text style={styles.permSub}>
              Allow audio access to list MP3, FLAC, M4A, and OGG files on your phone.
            </Text>
            <View style={styles.permActions}>
              <GlassPressable haptic onPress={onRequestPermission} style={styles.permBtn}>
                <Text style={styles.permBtnText}>Allow Access</Text>
              </GlassPressable>
              <GlassPressable haptic onPress={onPickFiles} style={styles.permGhostBtn}>
                <Text style={styles.permGhostText}>Pick Files</Text>
              </GlassPressable>
            </View>
          </View>
        </View>
      ) : null}

      {tracks.length > 0 ? (
        <View>
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={17} color={COLORS.inkDim} />
            <TextInput
              value={filter}
              onChangeText={setFilter}
              placeholder="Filter songs, artists, albums"
              placeholderTextColor={COLORS.inkDim}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.searchInput}
            />
            {filter.length > 0 ? (
              <GlassPressable onPress={() => setFilter('')} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color={COLORS.inkDim} />
              </GlassPressable>
            ) : null}
          </View>

          <View style={styles.quickRow}>
            <GlassPressable
              haptic
              onPress={() => onPlayTrack(filtered[0] ?? tracks[0], filtered.length ? filtered : tracks)}
              containerStyle={{ flex: 1 }}
              style={styles.playAllBtn}
            >
              <Ionicons name="play" size={16} color={COLORS.obsidian} />
              <Text style={styles.playAllText}>Play</Text>
            </GlassPressable>
            <GlassPressable
              haptic
              onPress={() => onPlayAllShuffle(filtered.length ? filtered : tracks)}
              containerStyle={{ flex: 1 }}
              style={styles.shuffleBtn}
            >
              <Ionicons name="shuffle" size={16} color={COLORS.primary} />
              <Text style={styles.shuffleText}>Shuffle</Text>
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
      refreshControl={
        <RefreshControl
          refreshing={scanning}
          onRefresh={onRescan}
          tintColor={COLORS.primary}
          colors={[COLORS.primary]}
          progressBackgroundColor={COLORS.obsidianElevated}
        />
      }
      renderItem={({ item, index }) => (
        <StationRow
          item={item}
          isCurrent={item.id === currentId}
          isPlaying={item.id === currentId && isPlaying}
          showDivider={index < filtered.length - 1}
          onPress={() => onPlayTrack(item, filtered)}
          onRemove={item.source === 'picker' ? () => onRemoveImported(item.id) : undefined}
          reduceMotion={reduceMotion}
        />
      )}
      ListEmptyComponent={
        scanning ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateText}>Scanning audio files…</Text>
          </View>
        ) : (
          <View style={styles.centerState}>
            <Ionicons name="musical-notes-outline" size={40} color={COLORS.inkDim} />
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
}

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
    minHeight: 38,
    paddingHorizontal: 15,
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
    minHeight: 38,
    paddingHorizontal: 15,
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
    minHeight: 38,
    paddingHorizontal: 15,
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
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
    marginBottom: SPACING.md,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.ink,
    paddingVertical: 9,
  },
  clearBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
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
