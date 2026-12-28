import React, { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from '../components/GlassPressable';
import { StationRow } from '../components/StationRow';

type FavSegment = 'saved' | 'recents';

interface FavoritesScreenProps {
  favorites: AudioItem[];
  recents: AudioItem[];
  currentId?: string;
  isPlaying: boolean;
  bottomPadding: number;
  reduceMotion?: boolean;
  onPlayItem: (item: AudioItem, list: AudioItem[]) => void;
  onToggleFavorite: (item: AudioItem) => void;
  onClearRecents: () => void;
  onBrowseRadio: () => void;
}

export function FavoritesScreen({
  favorites,
  recents,
  currentId,
  isPlaying,
  bottomPadding,
  reduceMotion = false,
  onPlayItem,
  onToggleFavorite,
  onClearRecents,
  onBrowseRadio,
}: FavoritesScreenProps) {
  const [segment, setSegment] = useState<FavSegment>('saved');
  const favoriteIds = new Set(favorites.map((f) => f.id));
  const data = segment === 'saved' ? favorites : recents;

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
          <Text style={styles.title}>Library</Text>
          <Text style={styles.subtitle}>
            {favorites.length} saved · {recents.length} recent
          </Text>
        </View>
        {segment === 'recents' && recents.length > 0 ? (
          <GlassPressable haptic onPress={confirmClearRecents} style={styles.clearBtn}>
            <Text style={styles.clearText}>Clear</Text>
          </GlassPressable>
        ) : null}
      </View>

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
          onPress={() => setSegment('recents')}
          containerStyle={{ flex: 1 }}
          style={[styles.segBtn, segment === 'recents' ? styles.segBtnActive : null]}
        >
          <Text style={[styles.segText, segment === 'recents' ? styles.segTextActive : null]}>
            Recent ({recents.length})
          </Text>
        </GlassPressable>
      </View>
    </View>
  );

  return (
    <FlatList
      data={data}
      keyExtractor={(item, idx) => `${segment}:${item.id}:${idx}`}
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
          onToggleFavorite={item.isLiveRadio ? () => onToggleFavorite(item) : undefined}
          reduceMotion={reduceMotion}
        />
      )}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Ionicons
            name={segment === 'saved' ? 'heart-outline' : 'time-outline'}
            size={40}
            color={COLORS.inkDim}
          />
          <Text style={styles.emptyTitle}>
            {segment === 'saved' ? 'No saved stations' : 'No recent listening'}
          </Text>
          <Text style={styles.emptyText}>
            {segment === 'saved'
              ? 'Tap the heart on any station to save it here.'
              : 'Stations and tracks you listen to appear here.'}
          </Text>
          <GlassPressable haptic onPress={onBrowseRadio} style={styles.ctaBtn}>
            <Text style={styles.ctaText}>Browse Radio</Text>
          </GlassPressable>
        </View>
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
});
