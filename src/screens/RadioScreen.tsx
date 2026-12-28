import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AudioItem, RADIO_PRESETS } from '../types/audio';
import {
  COLORS,
  FONTS,
  paletteForSeed,
  RADIUS,
  SPACING,
} from '../theme/tokens';
import { isSafeArtworkUrl } from '../services/security';
import { GlassPressable } from '../components/GlassPressable';
import { StationArtwork } from '../components/StationArtwork';
import { StationRow } from '../components/StationRow';

interface RadioScreenProps {
  presetsActiveId: string;
  stations: AudioItem[];
  loading: boolean;
  refreshing: boolean;
  errorMessage: string | null;
  searchQuery: string;
  currentId?: string;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  bottomPadding: number;
  reduceMotion?: boolean;
  onSelectPreset: (presetId: string) => void;
  onSearchChange: (text: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  onRefresh: () => void;
  onPlayStation: (item: AudioItem, list: AudioItem[]) => void;
  onToggleFavorite: (item: AudioItem) => void;
}

export function RadioScreen({
  presetsActiveId,
  stations,
  loading,
  refreshing,
  errorMessage,
  searchQuery,
  currentId,
  isPlaying,
  favoriteIds,
  bottomPadding,
  reduceMotion = false,
  onSelectPreset,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  onRefresh,
  onPlayStation,
  onToggleFavorite,
}: RadioScreenProps) {
  const isSearching = searchQuery.trim().length > 0;
  const featured = !isSearching && stations.length > 0 ? stations[0] : null;
  const featuredSafeArt =
    featured?.artworkUrl && isSafeArtworkUrl(featured.artworkUrl)
      ? featured.artworkUrl
      : null;
  const [spotTint] = paletteForSeed(featured?.title ?? 'Rudra');

  const listHeader = (
    <View>
      {/* Clean Apple Music-style title header — zero jargon or badges */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Radio</Text>
      </View>

      {/* Clean search bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={17} color={COLORS.inkDim} />
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          onSubmitEditing={onSearchSubmit}
          placeholder="Stations, genres, or cities"
          placeholderTextColor={COLORS.inkDim}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />
        {isSearching ? (
          <GlassPressable
            onPress={onClearSearch}
            style={styles.clearSearchBtn}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Ionicons name="close-circle" size={18} color={COLORS.inkDim} />
          </GlassPressable>
        ) : null}
      </View>

      {/* Editorial spotlight card */}
      {featured ? (
        <GlassPressable
          haptic
          scaleTo={0.985}
          onPress={() => onPlayStation(featured, stations)}
          style={styles.spotlight}
          accessibilityRole="button"
          accessibilityLabel={`Play featured station ${featured.title}`}
        >
          <LinearGradient
            colors={[spotTint, COLORS.obsidianElevated]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          {featuredSafeArt ? (
            <Image
              source={{ uri: featuredSafeArt }}
              style={styles.spotlightBgArt}
              blurRadius={28}
              resizeMode="cover"
            />
          ) : null}
          <View style={styles.spotlightScrim} />

          <View style={styles.spotlightInner}>
            <View style={styles.spotlightTextCol}>
              <View style={styles.kickerRow}>
                <View style={styles.kickerDot} />
                <Text style={styles.kickerText}>
                  {RADIO_PRESETS.find((p) => p.id === presetsActiveId)?.label ?? 'Featured'}
                </Text>
              </View>
              <Text numberOfLines={2} style={styles.spotlightTitle}>
                {featured.title}
              </Text>
              <Text numberOfLines={1} style={styles.spotlightSub}>
                {featured.subtitle}
              </Text>
              <View style={styles.spotlightPlayPill}>
                <Ionicons name="play" size={14} color={COLORS.obsidian} style={{ marginLeft: 1 }} />
                <Text style={styles.spotlightPlayText}>Play</Text>
              </View>
            </View>

            <StationArtwork
              uri={featured.artworkUrl}
              title={featured.title}
              isLiveRadio
              size={88}
              borderRadius={12}
              shadow
            />
          </View>
        </GlassPressable>
      ) : null}

      {/* Restrained genre chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.presetsRow}
      >
        {RADIO_PRESETS.map((preset) => {
          const active = !isSearching && preset.id === presetsActiveId;
          return (
            <GlassPressable
              key={preset.id}
              haptic
              scaleTo={0.95}
              onPress={() => onSelectPreset(preset.id)}
              style={[styles.presetPill, active ? styles.presetPillActive : null]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.presetLabel, active ? styles.presetLabelActive : null]}>
                {preset.label}
              </Text>
            </GlassPressable>
          );
        })}
      </ScrollView>

      {/* Section label */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {isSearching
            ? `Results for "${searchQuery.trim()}"`
            : 'Stations'}
        </Text>
        {!loading && stations.length > 0 ? (
          <Text style={styles.sectionCount}>{stations.length}</Text>
        ) : null}
      </View>

      {/* Error card */}
      {errorMessage ? (
        <GlassPressable
          haptic
          onPress={onRefresh}
          style={styles.errorCard}
          accessibilityRole="button"
          accessibilityLabel="Retry loading radio stations"
        >
          <Ionicons name="cloud-offline-outline" size={20} color={COLORS.danger} />
          <View style={{ flex: 1 }}>
            <Text style={styles.errorTitle}>{errorMessage}</Text>
            <Text style={styles.errorSub}>Tap to try again</Text>
          </View>
          <Text style={styles.retryAction}>Retry</Text>
        </GlassPressable>
      ) : null}
    </View>
  );

  return (
    <FlatList
      data={stations}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={listHeader}
      contentContainerStyle={[
        styles.listContent,
        { paddingBottom: bottomPadding },
      ]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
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
          isFavorite={favoriteIds.has(item.id)}
          showDivider={index < stations.length - 1}
          onPress={() => onPlayStation(item, stations)}
          onToggleFavorite={() => onToggleFavorite(item)}
          reduceMotion={reduceMotion}
        />
      )}
      ListEmptyComponent={
        loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.stateText}>Loading stations…</Text>
          </View>
        ) : !errorMessage ? (
          <View style={styles.centerState}>
            <Ionicons name="radio-outline" size={38} color={COLORS.inkDim} />
            <Text style={styles.stateTitle}>
              {isSearching ? 'No matching stations' : 'No stations available'}
            </Text>
            <Text style={styles.stateText}>
              {isSearching
                ? 'Try a shorter search like "lofi", "bbc", or "jazz".'
                : 'Pull down to refresh.'}
            </Text>
          </View>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingTop: 8,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: 4,
    paddingBottom: 12,
  },
  pageTitle: {
    fontFamily: FONTS.heading,
    fontSize: 31,
    letterSpacing: -0.7,
    color: COLORS.ink,
    lineHeight: 36,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    marginHorizontal: SPACING.lg,
    paddingHorizontal: 13,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.inputBg,
    marginBottom: SPACING.lg,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.ink,
    paddingVertical: 9,
  },
  clearSearchBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotlight: {
    marginHorizontal: SPACING.lg,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.obsidianElevated,
    marginBottom: SPACING.lg,
  },
  spotlightBgArt: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.24,
  },
  spotlightScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(11, 11, 13, 0.45)',
  },
  spotlightInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.lg,
    gap: 14,
  },
  spotlightTextCol: {
    flex: 1,
    minWidth: 0,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 5,
  },
  kickerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.liveCoral,
  },
  kickerText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
    letterSpacing: 0.2,
  },
  spotlightTitle: {
    fontFamily: FONTS.heading,
    fontSize: 20,
    color: COLORS.ink,
    lineHeight: 24,
    letterSpacing: -0.35,
  },
  spotlightSub: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  spotlightPlayPill: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
  },
  spotlightPlayText: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.obsidian,
  },
  presetsRow: {
    paddingHorizontal: SPACING.lg,
    gap: 8,
    paddingBottom: SPACING.lg,
  },
  presetPill: {
    minHeight: 36,
    paddingHorizontal: 15,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetPillActive: {
    backgroundColor: COLORS.primary,
  },
  presetLabel: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
  },
  presetLabelActive: {
    fontFamily: FONTS.heading,
    color: COLORS.obsidian,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    marginBottom: 4,
  },
  sectionTitle: {
    fontFamily: FONTS.heading,
    fontSize: 18,
    color: COLORS.ink,
    letterSpacing: -0.25,
  },
  sectionCount: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.sm,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.dangerSoft,
  },
  errorTitle: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  errorSub: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  retryAction: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: COLORS.danger,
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
  },
});
