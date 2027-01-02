import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem, Playlist } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { AnimatedFaceIcon } from '../components/AnimatedFaceIcon';
import { CurvySearchBar } from '../components/CurvySearchBar';
import { GlassActionButton } from '../components/GlassActionButton';
import { GlassDialog } from '../components/GlassDialog';
import { GlassPressable } from '../components/GlassPressable';
import { SlidingSegment } from '../components/SlidingSegment';
import { StationRow } from '../components/StationRow';

type FavSegment = 'saved' | 'recents' | 'playlists';

interface FavoritesScreenProps {
  favorites: AudioItem[];
  recents: AudioItem[];
  customStations?: AudioItem[];
  playlists?: Playlist[];
  quickSuggestions?: AudioItem[];
  currentId?: string;
  isPlaying: boolean;
  bottomPadding: number;
  accent?: string;
  reduceMotion?: boolean;
  onPlayItem: (item: AudioItem, list: AudioItem[]) => void;
  onLongPressItem?: (item: AudioItem) => void;
  onToggleFavorite: (item: AudioItem) => void;
  onDeleteCustomStation?: (id: string) => void;
  onClearRecents: () => void;
  onBrowseRadio: () => void;
  onCreatePlaylist?: (name: string) => void;
  onRenamePlaylist?: (playlistId: string, name: string) => void;
  onDeletePlaylist?: (playlistId: string) => void;
  onRemoveFromPlaylist?: (playlistId: string, itemId: string) => void;
  onShufflePlaylist?: (items: AudioItem[]) => void;
}

export const FavoritesScreen = React.memo(function FavoritesScreen({
  favorites,
  recents,
  customStations = [],
  playlists = [],
  quickSuggestions = [],
  currentId,
  isPlaying,
  bottomPadding,
  accent = COLORS.primary,
  reduceMotion = false,
  onPlayItem,
  onLongPressItem,
  onToggleFavorite,
  onDeleteCustomStation,
  onClearRecents,
  onBrowseRadio,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onRemoveFromPlaylist,
  onShufflePlaylist,
}: FavoritesScreenProps) {
  const [segment, setSegment] = useState<FavSegment>('saved');
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingPlaylistId, setEditingPlaylistId] = useState<string | null>(null);
  const [libFilter, setLibFilter] = useState('');

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const unfavCustomStations = useMemo(
    () => customStations.filter((c) => !favoriteIds.has(c.id)),
    [customStations, favoriteIds]
  );

  const confirmDeleteCustom = (item: AudioItem) => {
    Alert.alert('Delete Custom Stream', `Remove "${item.title}" from your custom streams?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDeleteCustomStation?.(item.id) },
    ]);
  };

  const activePlaylist = openPlaylistId ? playlists.find((p) => p.id === openPlaylistId) ?? null : null;
  const rawSegmentList =
    segment === 'saved'
      ? favorites
      : segment === 'recents'
        ? recents
        : activePlaylist
          ? activePlaylist.items
          : [];
  const showFilter = !activePlaylist && segment !== 'playlists' && rawSegmentList.length >= 5;
  const data = useMemo(() => {
    const q = libFilter.trim().toLowerCase();
    if (!showFilter || !q) return rawSegmentList;
    return rawSegmentList.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
  }, [libFilter, rawSegmentList, showFilter]);

  const submitPlaylist = () => {
    const clean = newName.trim();
    if (!clean) return;
    if (editingPlaylistId) {
      onRenamePlaylist?.(editingPlaylistId, clean);
    } else {
      onCreatePlaylist?.(clean);
    }
    setNewName('');
    setEditingPlaylistId(null);
    setNewOpen(false);
  };

  const openCreateModal = () => {
    setEditingPlaylistId(null);
    setNewName('');
    setNewOpen(true);
  };

  const openRenameModal = (pl: Playlist) => {
    setEditingPlaylistId(pl.id);
    setNewName(pl.name);
    setNewOpen(true);
  };

  const confirmClearRecents = () => {
    Alert.alert('Clear History', 'Remove all recently played stations and tracks?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: onClearRecents },
    ]);
  };

  const listHeader = (
    <View style={styles.headerBlock}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>{activePlaylist ? activePlaylist.name : 'Library'}</Text>
          <Text style={styles.subtitle}>
            {activePlaylist
              ? `${activePlaylist.items.length} ${activePlaylist.items.length === 1 ? 'item' : 'items'}`
              : `${favorites.length} saved · ${playlists.length} playlists · ${recents.length} recent`}
          </Text>
        </View>
        {activePlaylist ? (
          <GlassPressable
            haptic
            hitSlop={4}
            onPress={() => setOpenPlaylistId(null)}
            style={styles.clearBtn}
            accessibilityRole="button"
            accessibilityLabel="Back to playlists"
          >
            <Text style={[styles.clearText, { color: COLORS.ink }]}>Back</Text>
          </GlassPressable>
        ) : segment === 'recents' && recents.length > 0 ? (
          <GlassPressable
            haptic
            hitSlop={4}
            onPress={confirmClearRecents}
            style={styles.clearBtn}
            accessibilityRole="button"
            accessibilityLabel="Clear listening history"
          >
            <Text style={styles.clearText}>Clear</Text>
          </GlassPressable>
        ) : segment === 'playlists' ? (
          <GlassPressable
            haptic
            hitSlop={4}
            onPress={openCreateModal}
            style={[styles.clearBtn, { backgroundColor: accent }]}
            accessibilityRole="button"
            accessibilityLabel="Create new playlist"
          >
            <Text style={[styles.clearText, { color: COLORS.obsidian }]}>+ New</Text>
          </GlassPressable>
        ) : null}
      </View>

      {!activePlaylist ? (
        <SlidingSegment<FavSegment>
          options={[
            {
              id: 'saved',
              label: `Saved (${favorites.length})`,
              accessibilityLabel: `Saved stations, ${favorites.length}`,
            },
            {
              id: 'playlists',
              label: `Lists (${playlists.length})`,
              accessibilityLabel: `Playlists, ${playlists.length}`,
            },
            {
              id: 'recents',
              label: `Recent (${recents.length})`,
              accessibilityLabel: `Recent items, ${recents.length}`,
            },
          ]}
          value={segment}
          onChange={(next) => {
            setSegment(next);
            setLibFilter('');
          }}
          accent={accent}
          reduceMotion={reduceMotion}
          style={styles.segmentWrap}
        />
      ) : null}

      {showFilter ? (
        <View style={styles.filterWrap}>
          <CurvySearchBar
            value={libFilter}
            placeholder={segment === 'saved' ? 'Filter saved stations' : 'Filter recent listening'}
            accent={accent}
            onChangeText={setLibFilter}
            onClear={() => setLibFilter('')}
            reduceMotion={reduceMotion}
          />
        </View>
      ) : null}

      {segment === 'playlists' && !activePlaylist ? (
        <View style={styles.playlistList}>
          {playlists.map((pl) => (
            <View key={pl.id} style={styles.playlistCard}>
              <GlassPressable
                haptic
                scaleTo={0.985}
                onPress={() => setOpenPlaylistId(pl.id)}
                containerStyle={{ flex: 1 }}
                style={styles.playlistMainPress}
                accessibilityRole="button"
                accessibilityLabel={`Open playlist ${pl.name}`}
              >
                <View style={styles.playlistIcon}>
                  <Ionicons name="albums-outline" size={22} color={accent} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={styles.playlistName}>{pl.name}</Text>
                  <Text style={styles.playlistMeta}>
                    {pl.items.length} {pl.items.length === 1 ? 'track / station' : 'tracks & stations'}
                  </Text>
                </View>
              </GlassPressable>
              {pl.items.length > 0 ? (
                <GlassPressable
                  haptic
                  hitSlop={4}
                  onPress={() => onPlayItem(pl.items[0], pl.items)}
                  style={[styles.plPlayBtn, { backgroundColor: accent }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Play playlist ${pl.name}`}
                >
                  <Ionicons name="play" size={16} color={COLORS.obsidian} style={{ marginLeft: 1 }} />
                </GlassPressable>
              ) : null}
              {pl.items.length > 1 && onShufflePlaylist ? (
                <GlassPressable
                  haptic
                  hitSlop={4}
                  onPress={() => onShufflePlaylist(pl.items)}
                  style={styles.plTrashBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Shuffle playlist ${pl.name}`}
                >
                  <Ionicons name="shuffle" size={18} color={accent} />
                </GlassPressable>
              ) : null}
              {onRenamePlaylist ? (
                <GlassPressable
                  haptic
                  hitSlop={4}
                  onPress={() => openRenameModal(pl)}
                  style={styles.plTrashBtn}
                  accessibilityRole="button"
                  accessibilityLabel={`Rename playlist ${pl.name}`}
                >
                  <Ionicons name="create-outline" size={18} color={COLORS.inkMuted} />
                </GlassPressable>
              ) : null}
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={() =>
                  Alert.alert('Delete Playlist', `Delete "${pl.name}"?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => onDeletePlaylist?.(pl.id) },
                  ])
                }
                style={styles.plTrashBtn}
                accessibilityRole="button"
                accessibilityLabel={`Delete playlist ${pl.name}`}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.inkDim} />
              </GlassPressable>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  return (
    <>
    <FlatList
      data={data}
      keyExtractor={(item, idx) => `${segment}:${activePlaylist?.id ?? ''}:${item.id}:${idx}`}
      ListHeaderComponent={listHeader}
      contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding }]}
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={5}
      removeClippedSubviews
      renderItem={({ item, index }) => (
        <StationRow
          item={item}
          isCurrent={item.id === currentId}
          isPlaying={item.id === currentId && isPlaying}
          isFavorite={item.isLiveRadio ? favoriteIds.has(item.id) : false}
          showDivider={index < data.length - 1}
          accent={accent}
          onPress={() => onPlayItem(item, data)}
          onLongPress={onLongPressItem ? () => onLongPressItem(item) : undefined}
          onToggleFavorite={!activePlaylist && item.isLiveRadio ? () => onToggleFavorite(item) : undefined}
          onRemove={
            activePlaylist
              ? () => onRemoveFromPlaylist?.(activePlaylist.id, item.id)
              : segment === 'saved' && item.id.startsWith('custom:') && onDeleteCustomStation
                ? () => confirmDeleteCustom(item)
                : undefined
          }
          reduceMotion={reduceMotion}
        />
      )}
      ListFooterComponent={
        segment === 'saved' && unfavCustomStations.length > 0 && onDeleteCustomStation ? (
          <View style={styles.customFooter}>
            <Text style={styles.customFooterLabel}>Custom streams</Text>
            {unfavCustomStations.map((item, idx) => (
              <StationRow
                key={item.id}
                item={item}
                isCurrent={item.id === currentId}
                isPlaying={item.id === currentId && isPlaying}
                isFavorite={false}
                showDivider={idx < unfavCustomStations.length - 1}
                accent={accent}
                onPress={() => onPlayItem(item, unfavCustomStations)}
                onLongPress={onLongPressItem ? () => onLongPressItem(item) : undefined}
                onToggleFavorite={() => onToggleFavorite(item)}
                onRemove={() => confirmDeleteCustom(item)}
                reduceMotion={reduceMotion}
              />
            ))}
          </View>
        ) : undefined
      }
      ListEmptyComponent={
        segment === 'playlists' && !activePlaylist && playlists.length > 0 ? undefined : (
        <View style={styles.empty}>
          <AnimatedFaceIcon size={64} color={COLORS.inkDim} reduceMotion={reduceMotion} />
          <Text style={styles.emptyTitle}>
            {showFilter && libFilter.trim()
              ? 'No matching items'
              : segment === 'saved'
                ? 'No saved stations'
                : segment === 'playlists'
                  ? activePlaylist ? 'Playlist is empty' : 'No playlists yet'
                  : 'No recent listening'}
          </Text>
          <Text style={styles.emptyText}>
            {showFilter && libFilter.trim()
              ? 'Try a different keyword or clear the filter.'
              : segment === 'saved'
                ? 'Tap the heart on any station to save it here.'
                : segment === 'playlists'
                  ? activePlaylist
                    ? 'Open Now Playing and tap "+ List" to add songs or radio stations.'
                    : 'Mix live radio and local songs into Gym, Night Drive, or Chill.'
                  : 'Stations and tracks you listen to appear here.'}
          </Text>
          {segment === 'playlists' && !activePlaylist ? (
            <GlassActionButton
              label="Create Playlist"
              icon="add"
              accent={accent}
              reduceMotion={reduceMotion}
              onPress={openCreateModal}
              style={{ marginTop: SPACING.sm }}
              accessibilityLabel="Create new playlist"
            />
          ) : (
            <GlassActionButton
              label="Browse Radio"
              icon="radio-outline"
              accent={accent}
              reduceMotion={reduceMotion}
              onPress={onBrowseRadio}
              style={{ marginTop: SPACING.sm }}
              accessibilityLabel="Browse radio stations"
            />
          )}
          {segment === 'saved' && quickSuggestions.length > 0 ? (
            <View style={styles.suggestWrap}>
              <Text style={styles.suggestLabel}>Quick add popular stations</Text>
              <View style={styles.suggestRow}>
                {quickSuggestions.slice(0, 5).map((st) => (
                  <GlassPressable
                    key={st.id}
                    haptic
                    hitSlop={4}
                    scaleTo={0.95}
                    onPress={() => onToggleFavorite(st)}
                    style={styles.suggestChip}
                    accessibilityRole="button"
                    accessibilityLabel={`Save station ${st.title}`}
                  >
                    <Ionicons name="add" size={14} color={accent} />
                    <Text numberOfLines={1} style={styles.suggestChipText}>
                      {st.title}
                    </Text>
                  </GlassPressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>
        )
      }
    />

    <GlassDialog
      visible={newOpen}
      onClose={() => setNewOpen(false)}
      reduceMotion={reduceMotion}
      accessibilityCloseLabel="Close new playlist dialog"
    >
      <Text style={styles.modalTitle}>
        {editingPlaylistId ? 'Rename Playlist' : 'New Playlist'}
      </Text>
      <TextInput
        value={newName}
        onChangeText={setNewName}
        placeholder="e.g. Night Drive, Gym, Chill"
        placeholderTextColor={COLORS.inkDim}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={submitPlaylist}
        accessibilityLabel="Playlist name"
        style={styles.modalInput}
        maxLength={48}
      />
      <View style={styles.modalActions}>
        <GlassPressable
          haptic
          hitSlop={4}
          onPress={() => {
            setEditingPlaylistId(null);
            setNewOpen(false);
          }}
          style={styles.clearBtn}
          accessibilityRole="button"
          accessibilityLabel="Cancel playlist dialog"
        >
          <Text style={[styles.clearText, { color: COLORS.ink }]}>Cancel</Text>
        </GlassPressable>
        <GlassPressable
          haptic
          hitSlop={4}
          onPress={submitPlaylist}
          style={[styles.clearBtn, { backgroundColor: accent }]}
          accessibilityRole="button"
          accessibilityLabel={editingPlaylistId ? 'Save playlist name' : 'Create playlist'}
        >
          <Text style={[styles.clearText, { color: COLORS.obsidian }]}>
            {editingPlaylistId ? 'Save' : 'Create'}
          </Text>
        </GlassPressable>
      </View>
    </GlassDialog>
    </>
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
  clearBtn: {
    minHeight: 40,
    paddingHorizontal: 15,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: COLORS.danger,
  },
  segmentWrap: {
    marginBottom: SPACING.md,
  },
  filterWrap: {
    marginBottom: SPACING.md,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: SPACING.xl,
    gap: 10,
  },
  emptyTitle: {
    fontFamily: FONTS.heading,
    fontSize: 17,
    color: COLORS.ink,
  },
  emptyText: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    textAlign: 'center',
    maxWidth: 260,
    lineHeight: 19,
  },
  ctaBtn: {
    marginTop: SPACING.sm,
    minHeight: 42,
    paddingHorizontal: 22,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontFamily: FONTS.heading,
    fontSize: 14,
    color: COLORS.obsidian,
  },
  suggestWrap: {
    marginTop: 28,
    width: '100%',
    alignItems: 'center',
  },
  suggestLabel: {
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    letterSpacing: 0.1,
    color: COLORS.inkMuted,
    marginBottom: 10,
  },
  suggestRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  suggestChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    maxWidth: 230,
  },
  suggestChipText: {
    flexShrink: 1,
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  playlistList: {
    gap: 10,
    marginBottom: SPACING.md,
  },
  playlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.obsidianElevated,
    borderRadius: RADIUS.md,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 6,
  },
  playlistMainPress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  playlistIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playlistName: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    color: COLORS.ink,
  },
  playlistMeta: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
    marginTop: 2,
  },
  plPlayBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plTrashBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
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
    gap: 12,
  },
  modalTitle: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.ink,
  },
  modalInput: {
    backgroundColor: '#0E0E12',
    borderRadius: RADIUS.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.14)',
    color: COLORS.ink,
    fontFamily: FONTS.body,
    fontSize: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  customFooter: {
    marginTop: SPACING.lg,
  },
  customFooterLabel: {
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    letterSpacing: 0.15,
    color: COLORS.inkMuted,
    paddingHorizontal: SPACING.lg,
    marginBottom: 4,
  },
});
