import React, { useState } from 'react';
import { Alert, FlatList, Modal, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem, Playlist } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from '../components/GlassPressable';
import { StationRow } from '../components/StationRow';

type FavSegment = 'saved' | 'recents' | 'playlists';

interface FavoritesScreenProps {
  favorites: AudioItem[];
  recents: AudioItem[];
  playlists?: Playlist[];
  quickSuggestions?: AudioItem[];
  currentId?: string;
  isPlaying: boolean;
  bottomPadding: number;
  reduceMotion?: boolean;
  onPlayItem: (item: AudioItem, list: AudioItem[]) => void;
  onToggleFavorite: (item: AudioItem) => void;
  onClearRecents: () => void;
  onBrowseRadio: () => void;
  onCreatePlaylist?: (name: string) => void;
  onDeletePlaylist?: (playlistId: string) => void;
  onRemoveFromPlaylist?: (playlistId: string, itemId: string) => void;
}

export function FavoritesScreen({
  favorites,
  recents,
  playlists = [],
  quickSuggestions = [],
  currentId,
  isPlaying,
  bottomPadding,
  reduceMotion = false,
  onPlayItem,
  onToggleFavorite,
  onClearRecents,
  onBrowseRadio,
  onCreatePlaylist,
  onDeletePlaylist,
  onRemoveFromPlaylist,
}: FavoritesScreenProps) {
  const [segment, setSegment] = useState<FavSegment>('saved');
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [newName, setNewName] = useState('');

  const favoriteIds = new Set(favorites.map((f) => f.id));
  const activePlaylist = openPlaylistId ? playlists.find((p) => p.id === openPlaylistId) ?? null : null;
  const data =
    segment === 'saved'
      ? favorites
      : segment === 'recents'
        ? recents
        : activePlaylist
          ? activePlaylist.items
          : [];

  const submitPlaylist = () => {
    const clean = newName.trim();
    if (!clean) return;
    onCreatePlaylist?.(clean);
    setNewName('');
    setNewOpen(false);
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
          <GlassPressable haptic onPress={() => setOpenPlaylistId(null)} style={styles.clearBtn}>
            <Text style={[styles.clearText, { color: COLORS.ink }]}>Back</Text>
          </GlassPressable>
        ) : segment === 'recents' && recents.length > 0 ? (
          <GlassPressable haptic onPress={confirmClearRecents} style={styles.clearBtn}>
            <Text style={styles.clearText}>Clear</Text>
          </GlassPressable>
        ) : segment === 'playlists' ? (
          <GlassPressable haptic onPress={() => setNewOpen(true)} style={[styles.clearBtn, { backgroundColor: COLORS.primary }]}>
            <Text style={[styles.clearText, { color: COLORS.obsidian }]}>+ New</Text>
          </GlassPressable>
        ) : null}
      </View>

      {!activePlaylist ? (
        <View style={styles.segmentWrap}>
          <GlassPressable
            haptic
            scaleTo={0.97}
            onPress={() => setSegment('saved')}
            containerStyle={{ flex: 1 }}
            style={[styles.segBtn, segment === 'saved' ? styles.segBtnActive : null]}
          >
            <Text style={[styles.segText, segment === 'saved' ? styles.segTextActive : null]}>
              Saved ({favorites.length})
            </Text>
          </GlassPressable>
          <GlassPressable
            haptic
            scaleTo={0.97}
            onPress={() => setSegment('playlists')}
            containerStyle={{ flex: 1 }}
            style={[styles.segBtn, segment === 'playlists' ? styles.segBtnActive : null]}
          >
            <Text style={[styles.segText, segment === 'playlists' ? styles.segTextActive : null]}>
              Lists ({playlists.length})
            </Text>
          </GlassPressable>
          <GlassPressable
            haptic
            scaleTo={0.97}
            onPress={() => setSegment('recents')}
            containerStyle={{ flex: 1 }}
            style={[styles.segBtn, segment === 'recents' ? styles.segBtnActive : null]}
          >
            <Text style={[styles.segText, segment === 'recents' ? styles.segTextActive : null]}>
              Recent ({recents.length})
            </Text>
          </GlassPressable>
        </View>
      ) : null}

      {segment === 'playlists' && !activePlaylist ? (
        <View style={styles.playlistList}>
          {playlists.map((pl) => (
            <GlassPressable
              key={pl.id}
              haptic
              scaleTo={0.985}
              onPress={() => setOpenPlaylistId(pl.id)}
              style={styles.playlistCard}
            >
              <View style={styles.playlistIcon}>
                <Ionicons name="albums-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.playlistName}>{pl.name}</Text>
                <Text style={styles.playlistMeta}>
                  {pl.items.length} {pl.items.length === 1 ? 'track / station' : 'tracks & stations'}
                </Text>
              </View>
              {pl.items.length > 0 ? (
                <GlassPressable
                  haptic
                  onPress={() => onPlayItem(pl.items[0], pl.items)}
                  style={styles.plPlayBtn}
                >
                  <Ionicons name="play" size={16} color={COLORS.obsidian} style={{ marginLeft: 1 }} />
                </GlassPressable>
              ) : null}
              <GlassPressable
                haptic
                onPress={() =>
                  Alert.alert('Delete Playlist', `Delete "${pl.name}"?`, [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => onDeletePlaylist?.(pl.id) },
                  ])
                }
                style={styles.plTrashBtn}
              >
                <Ionicons name="trash-outline" size={17} color={COLORS.inkDim} />
              </GlassPressable>
            </GlassPressable>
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
      renderItem={({ item, index }) => (
        <StationRow
          item={item}
          isCurrent={item.id === currentId}
          isPlaying={item.id === currentId && isPlaying}
          isFavorite={item.isLiveRadio ? favoriteIds.has(item.id) : false}
          showDivider={index < data.length - 1}
          onPress={() => onPlayItem(item, data)}
          onToggleFavorite={!activePlaylist && item.isLiveRadio ? () => onToggleFavorite(item) : undefined}
          onRemove={activePlaylist ? () => onRemoveFromPlaylist?.(activePlaylist.id, item.id) : undefined}
          reduceMotion={reduceMotion}
        />
      )}
      ListEmptyComponent={
        segment === 'playlists' && !activePlaylist && playlists.length > 0 ? undefined : (
        <View style={styles.empty}>
          <Ionicons
            name={segment === 'saved' ? 'heart-outline' : segment === 'playlists' ? 'albums-outline' : 'time-outline'}
            size={40}
            color={COLORS.inkDim}
          />
          <Text style={styles.emptyTitle}>
            {segment === 'saved'
              ? 'No saved stations'
              : segment === 'playlists'
                ? activePlaylist ? 'Playlist is empty' : 'No playlists yet'
                : 'No recent listening'}
          </Text>
          <Text style={styles.emptyText}>
            {segment === 'saved'
              ? 'Tap the heart on any station to save it here.'
              : segment === 'playlists'
                ? activePlaylist
                  ? 'Open Now Playing and tap "+ List" to add songs or radio stations.'
                  : 'Mix live radio and local songs into Gym, Night Drive, or Chill.'
                : 'Stations and tracks you listen to appear here.'}
          </Text>
          {segment === 'playlists' && !activePlaylist ? (
            <GlassPressable haptic onPress={() => setNewOpen(true)} style={styles.ctaBtn}>
              <Text style={styles.ctaText}>Create Playlist</Text>
            </GlassPressable>
          ) : (
            <GlassPressable haptic onPress={onBrowseRadio} style={styles.ctaBtn}>
              <Text style={styles.ctaText}>Browse Radio</Text>
            </GlassPressable>
          )}
          {segment === 'saved' && quickSuggestions.length > 0 ? (
            <View style={styles.suggestWrap}>
              <Text style={styles.suggestLabel}>QUICK ADD POPULAR STATIONS</Text>
              <View style={styles.suggestRow}>
                {quickSuggestions.slice(0, 5).map((st) => (
                  <GlassPressable
                    key={st.id}
                    haptic
                    scaleTo={0.95}
                    onPress={() => onToggleFavorite(st)}
                    style={styles.suggestChip}
                  >
                    <Ionicons name="add" size={14} color={COLORS.primary} />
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

    <Modal visible={newOpen} transparent animationType="fade" onRequestClose={() => setNewOpen(false)}>
      <View style={styles.modalScrim}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>New Playlist</Text>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="e.g. Night Drive, Gym, Chill"
            placeholderTextColor={COLORS.inkDim}
            style={styles.modalInput}
            maxLength={48}
          />
          <View style={styles.modalActions}>
            <GlassPressable haptic onPress={() => setNewOpen(false)} style={styles.clearBtn}>
              <Text style={[styles.clearText, { color: COLORS.ink }]}>Cancel</Text>
            </GlassPressable>
            <GlassPressable haptic onPress={submitPlaylist} style={[styles.clearBtn, { backgroundColor: COLORS.primary }]}>
              <Text style={[styles.clearText, { color: COLORS.obsidian }]}>Create</Text>
            </GlassPressable>
          </View>
        </View>
      </View>
    </Modal>
    </>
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
  clearBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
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
    flexDirection: 'row',
    padding: 3,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
    marginBottom: SPACING.md,
    gap: 3,
  },
  segBtn: {
    minHeight: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segBtnActive: {
    backgroundColor: '#2A2A31',
  },
  segText: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  segTextActive: {
    fontFamily: FONTS.heading,
    color: COLORS.primary,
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
    fontFamily: FONTS.body,
    fontSize: 11,
    letterSpacing: 0.7,
    color: COLORS.inkDim,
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
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    maxWidth: 190,
  },
  suggestChipText: {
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
    gap: 12,
    backgroundColor: COLORS.obsidianElevated,
    borderRadius: RADIUS.md,
    padding: 12,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plTrashBtn: {
    width: 34,
    height: 34,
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
});
