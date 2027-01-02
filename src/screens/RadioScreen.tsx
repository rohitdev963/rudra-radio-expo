import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
import { isSafeArtworkUrl, isSafePublicHttpsUrl } from '../services/security';
import { AmpPlayButton } from '../components/AmpPlayButton';
import { AnimatedFaceIcon } from '../components/AnimatedFaceIcon';
import { CurvySearchBar } from '../components/CurvySearchBar';
import { EqBars } from '../components/EqBars';
import { GlassButtonGroup } from '../components/GlassButtonGroup';
import { GlassDialog } from '../components/GlassDialog';
import { GlassPressable } from '../components/GlassPressable';
import { StationArtwork } from '../components/StationArtwork';
import { StationRow } from '../components/StationRow';

interface RadioScreenProps {
  presetsActiveId: string;
  stations: AudioItem[];
  recents?: AudioItem[];
  quickDial?: (AudioItem | null)[];
  streamHealth?: Record<string, number>;
  loading: boolean;
  refreshing: boolean;
  errorMessage: string | null;
  searchQuery: string;
  recentSearches?: string[];
  currentId?: string;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  bottomPadding: number;
  accent?: string;
  reduceMotion?: boolean;
  onSelectPreset: (presetId: string) => void;
  onSearchChange: (text: string) => void;
  onSearchSubmit: () => void;
  onClearSearch: () => void;
  onSelectRecentSearch?: (query: string) => void;
  onClearRecentSearches?: () => void;
  onRefresh: () => void;
  onPlayStation: (item: AudioItem, list: AudioItem[]) => void;
  onTogglePlay?: () => void;
  onLongPressItem?: (item: AudioItem) => void;
  onToggleFavorite: (item: AudioItem) => void;
  onQuickDialTap?: (slotIdx: number) => void;
  onQuickDialLongPress?: (slotIdx: number) => void;
  onAddCustomStation: (name: string, url: string, tag: string) => void;
  onSurpriseMe: () => void;
}

export const RadioScreen = React.memo(function RadioScreen({
  presetsActiveId,
  stations,
  recents = [],
  quickDial = [],
  streamHealth = {},
  loading,
  refreshing,
  errorMessage,
  searchQuery,
  recentSearches = [],
  currentId,
  isPlaying,
  favoriteIds,
  bottomPadding,
  accent = COLORS.primary,
  reduceMotion = false,
  onSelectPreset,
  onSearchChange,
  onSearchSubmit,
  onClearSearch,
  onSelectRecentSearch,
  onClearRecentSearches,
  onRefresh,
  onPlayStation,
  onTogglePlay,
  onLongPressItem,
  onToggleFavorite,
  onQuickDialTap,
  onQuickDialLongPress,
  onAddCustomStation,
  onSurpriseMe,
}: RadioScreenProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customTag, setCustomTag] = useState('');
  const urlInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const tagInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const presetsScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    const idx = RADIO_PRESETS.findIndex((p) => p.id === presetsActiveId);
    if (idx < 0) return;
    presetsScrollRef.current?.scrollTo({
      x: Math.max(0, idx * 78 - 110),
      animated: !reduceMotion,
    });
  }, [presetsActiveId, reduceMotion]);

  const submitCustomStation = () => {
    const name = customName.trim();
    const url = customUrl.trim();
    if (!name) {
      Alert.alert('Missing Name', 'Please enter a station name.');
      return;
    }
    if (!isSafePublicHttpsUrl(url)) {
      Alert.alert('Invalid Stream URL', 'Only public HTTPS stream URLs (.mp3, .aac, .m3u8) are allowed.');
      return;
    }
    onAddCustomStation(name, url, customTag.trim());
    setCustomName('');
    setCustomUrl('');
    setCustomTag('');
    setAddOpen(false);
  };

  const isSearching = searchQuery.trim().length > 0;
  const featured = !isSearching && stations.length > 0 ? stations[0] : null;
  const listStations = useMemo(() => {
    const base = featured && stations.length > 1 ? stations.slice(1) : stations;
    if (Object.keys(streamHealth).length === 0) return base;
    return [...base].sort((a, b) => {
      const fa = (streamHealth[a.streamUrl.trim().toLowerCase()] ?? 0) >= 2 ? 1 : 0;
      const fb = (streamHealth[b.streamUrl.trim().toLowerCase()] ?? 0) >= 2 ? 1 : 0;
      return fa - fb;
    });
  }, [featured, stations, streamHealth]);
  const featuredSafeArt =
    featured?.artworkUrl && isSafeArtworkUrl(featured.artworkUrl)
      ? featured.artworkUrl
      : null;
  const [spotTint] = paletteForSeed(featured?.id ?? featured?.title ?? 'Rudra');
  const activePresetLabel = RADIO_PRESETS.find((p) => p.id === presetsActiveId)?.label ?? 'Featured';

  const isFeaturedCurrent = Boolean(featured && currentId === featured.id);
  const isFeaturedPlaying = isFeaturedCurrent && isPlaying;
  const handleFeaturedAction = () => {
    if (!featured) return;
    if (isFeaturedCurrent && onTogglePlay) onTogglePlay();
    else onPlayStation(featured, stations);
  };

  const listHeader = (
    <View>
      {/* Clean header with Lucky & Add Stream actions */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Radio</Text>
        <GlassButtonGroup compact>
          <GlassPressable
            haptic
            hitSlop={4}
            scaleTo={0.9}
            onPress={onSurpriseMe}
            style={styles.headerGroupBtn}
            accessibilityRole="button"
            accessibilityLabel="Surprise me with a random station"
          >
            <Ionicons name="dice-outline" size={19} color={accent} />
          </GlassPressable>
          <GlassPressable
            haptic
            hitSlop={4}
            scaleTo={0.9}
            onPress={() => setAddOpen(true)}
            style={styles.headerGroupBtn}
            accessibilityRole="button"
            accessibilityLabel="Add custom HTTPS radio stream"
          >
            <Ionicons name="add" size={22} color={COLORS.ink} />
          </GlassPressable>
        </GlassButtonGroup>
      </View>

      {/* Uiverse curvy-earwig-22 inspired rotating-border search bar */}
      <View style={styles.searchOuter}>
        <CurvySearchBar
          value={searchQuery}
          placeholder="Stations, genres, or cities"
          accent={accent}
          onChangeText={onSearchChange}
          onSubmitEditing={onSearchSubmit}
          onClear={onClearSearch}
          reduceMotion={reduceMotion}
        />
        {!isSearching && recentSearches.length > 0 && onSelectRecentSearch ? (
          <View style={styles.recentSearchRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentSearchScroll}
            >
              {recentSearches.map((q) => (
                <GlassPressable
                  key={`sq:${q}`}
                  haptic
                  hitSlop={4}
                  scaleTo={0.94}
                  onPress={() => onSelectRecentSearch(q)}
                  style={styles.recentSearchChip}
                  accessibilityRole="button"
                  accessibilityLabel={`Search ${q}`}
                >
                  <Ionicons name="time-outline" size={12} color={COLORS.inkDim} />
                  <Text numberOfLines={1} style={styles.recentSearchText}>
                    {q}
                  </Text>
                </GlassPressable>
              ))}
              {onClearRecentSearches ? (
                <GlassPressable
                  haptic
                  hitSlop={4}
                  scaleTo={0.92}
                  onPress={onClearRecentSearches}
                  style={styles.recentSearchClear}
                  accessibilityRole="button"
                  accessibilityLabel="Clear recent searches"
                >
                  <Ionicons name="close" size={13} color={COLORS.inkDim} />
                </GlassPressable>
              ) : null}
            </ScrollView>
          </View>
        ) : null}
      </View>

      {/* Editorial spotlight card */}
      {featured ? (
        <GlassPressable
          haptic
          scaleTo={0.985}
          onPress={handleFeaturedAction}
          style={styles.spotlight}
          accessibilityRole="button"
          accessibilityLabel={
            isFeaturedPlaying
              ? `Pause featured station ${featured.title}`
              : `Play featured station ${featured.title}`
          }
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
              <Text numberOfLines={2} style={styles.spotlightTitle}>
                {featured.title}
              </Text>
              <Text numberOfLines={1} style={styles.spotlightSub}>
                {`${activePresetLabel} · ${featured.subtitle}`}
              </Text>
              <AmpPlayButton
                isPlaying={isFeaturedPlaying}
                playingLabel={onTogglePlay ? 'Pause' : 'Playing'}
                reduceMotion={reduceMotion}
                onPress={handleFeaturedAction}
                accessibilityLabel={
                  isFeaturedPlaying
                    ? `Pause ${featured.title}`
                    : `Play featured station ${featured.title}`
                }
              />
            </View>

            <StationArtwork
              uri={featured.artworkUrl}
              seed={featured.id}
              title={featured.title}
              isLiveRadio
              size={88}
              borderRadius={12}
              shadow
              cropBorder
            />
          </View>
        </GlassPressable>
      ) : null}

      {/* Braun pocket-radio quick-dial presets (1-5) */}
      {!isSearching && quickDial.length > 0 && onQuickDialTap ? (
        <View style={styles.quickDialWrap}>
          <GlassButtonGroup fullWidth>
            {quickDial.map((slot, idx) => {
              const active = Boolean(slot && slot.id === currentId);
              const filled = Boolean(slot);
              return (
                <GlassPressable
                  key={`qd:${idx}`}
                  haptic
                  scaleTo={0.92}
                  onPress={() => onQuickDialTap(idx)}
                  onLongPress={onQuickDialLongPress ? () => onQuickDialLongPress(idx) : undefined}
                  delayLongPress={360}
                  containerStyle={{ flex: 1 }}
                  style={[
                    styles.quickDialSlot,
                    active ? { backgroundColor: `${accent}22` } : null,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={
                    slot
                      ? `Preset ${idx + 1}: ${slot.title}. Long press to reassign`
                      : `Empty preset ${idx + 1}. Tap or long press to pin current station`
                  }
                >
                  <Text
                    style={[
                      styles.quickDialNum,
                      filled ? { color: active ? accent : COLORS.ink } : { color: COLORS.inkDim },
                    ]}
                  >
                    {idx + 1}
                  </Text>
                  <View
                    style={[
                      styles.quickDialDot,
                      filled
                        ? { backgroundColor: active ? accent : 'rgba(255,255,255,0.45)' }
                        : { backgroundColor: 'rgba(255,255,255,0.10)' },
                    ]}
                  />
                </GlassPressable>
              );
            })}
          </GlassButtonGroup>
        </View>
      ) : null}

      {/* Recently Played quick strip (momentum snap carousel) */}
      {!isSearching && recents.length > 0 ? (
        <View style={styles.recentWrap}>
          <Text style={styles.recentLabel}>Jump back in</Text>
          <View style={styles.recentScrollWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              snapToInterval={82}
              decelerationRate="fast"
              snapToAlignment="start"
              contentContainerStyle={styles.recentRow}
            >
            {recents.slice(0, 8).map((item) => {
              const isRecCurrent = item.id === currentId;
              return (
                <GlassPressable
                  key={`rec:${item.id}`}
                  haptic
                  scaleTo={0.95}
                  onPress={() => onPlayStation(item, recents)}
                  onLongPress={onLongPressItem ? () => onLongPressItem(item) : undefined}
                  delayLongPress={360}
                  style={styles.recentCard}
                  accessibilityRole="button"
                  accessibilityLabel={`Play recent ${item.title}${isRecCurrent ? ', currently active' : ''}`}
                >
                  <View
                    style={[
                      styles.recentArtWrap,
                      isRecCurrent ? { borderColor: accent } : null,
                    ]}
                  >
                    <StationArtwork
                      uri={item.artworkUrl}
                      seed={item.id}
                      title={item.title}
                      isLiveRadio={item.isLiveRadio}
                      size={68}
                      borderRadius={11}
                      cropBorder={item.isLiveRadio}
                    />
                    {isRecCurrent ? (
                      <View style={styles.recentEqOverlay}>
                        <EqBars
                          active={isPlaying}
                          size="sm"
                          color={item.isLiveRadio ? COLORS.liveCoral : accent}
                          reduceMotion={reduceMotion}
                        />
                      </View>
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.recentTitle,
                      isRecCurrent ? { color: accent, fontFamily: FONTS.heading } : null,
                    ]}
                  >
                    {item.title}
                  </Text>
                </GlassPressable>
              );
            })}
            </ScrollView>
            <LinearGradient
              pointerEvents="none"
              colors={['rgba(11,11,13,0)', 'rgba(11,11,13,0.72)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.recentRightFade}
            />
          </View>
        </View>
      ) : null}

      {/* Restrained genre chips */}
      <ScrollView
        ref={presetsScrollRef}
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
              hitSlop={6}
              scaleTo={0.95}
              onPress={() => onSelectPreset(preset.id)}
              style={[
                styles.presetPill,
                active ? { backgroundColor: accent } : null,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`Filter by ${preset.label}`}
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
    <>
    <FlatList
      data={listStations}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={listHeader}
      contentContainerStyle={[
        styles.listContent,
        { paddingBottom: bottomPadding },
      ]}
      keyboardShouldPersistTaps="handled"
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={5}
      removeClippedSubviews
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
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
          isFavorite={favoriteIds.has(item.id)}
          warning={(streamHealth[item.streamUrl.trim().toLowerCase()] ?? 0) >= 2}
          showDivider={index < listStations.length - 1}
          accent={accent}
          onPress={() => onPlayStation(item, stations)}
          onLongPress={onLongPressItem ? () => onLongPressItem(item) : undefined}
          onToggleFavorite={() => onToggleFavorite(item)}
          reduceMotion={reduceMotion}
        />
      )}
      ListEmptyComponent={
        loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={accent} />
            <Text style={styles.stateText}>Loading stations…</Text>
          </View>
        ) : !errorMessage ? (
          <View style={styles.centerState}>
            <AnimatedFaceIcon size={64} color={COLORS.inkDim} reduceMotion={reduceMotion} />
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

    <GlassDialog
      visible={addOpen}
      onClose={() => setAddOpen(false)}
      reduceMotion={reduceMotion}
      accessibilityCloseLabel="Close add custom stream dialog"
    >
      <Text style={styles.modalTitle}>Add Custom Stream</Text>
      <Text style={styles.modalHint}>
        Paste any public HTTPS radio URL (.mp3, .aac, .m3u8).
      </Text>
      <TextInput
        value={customName}
        onChangeText={setCustomName}
        placeholder="Station name"
        placeholderTextColor={COLORS.inkDim}
        autoFocus
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => urlInputRef.current?.focus()}
        accessibilityLabel="Custom station name"
        style={styles.modalInput}
      />
      <TextInput
        ref={urlInputRef}
        value={customUrl}
        onChangeText={setCustomUrl}
        placeholder="https://stream.example.com/live.mp3"
        placeholderTextColor={COLORS.inkDim}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => tagInputRef.current?.focus()}
        accessibilityLabel="Custom stream HTTPS URL"
        style={styles.modalInput}
      />
      <TextInput
        ref={tagInputRef}
        value={customTag}
        onChangeText={setCustomTag}
        placeholder="Genre or city (optional)"
        placeholderTextColor={COLORS.inkDim}
        returnKeyType="done"
        onSubmitEditing={submitCustomStation}
        accessibilityLabel="Custom station genre or city"
        style={styles.modalInput}
      />
      <View style={styles.modalActions}>
        <GlassPressable
          haptic
          hitSlop={4}
          onPress={() => setAddOpen(false)}
          style={styles.modalGhostBtn}
          accessibilityRole="button"
          accessibilityLabel="Cancel adding custom station"
        >
          <Text style={styles.modalGhostText}>Cancel</Text>
        </GlassPressable>
        <GlassPressable
          haptic
          hitSlop={4}
          onPress={submitCustomStation}
          style={[styles.modalPrimaryBtn, { backgroundColor: accent }]}
          accessibilityRole="button"
          accessibilityLabel="Save custom station"
        >
          <Text style={styles.modalPrimaryText}>Save Station</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: 4,
    paddingBottom: 12,
  },
  headerGroupBtn: {
    width: 44,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentScrollWrap: {
    position: 'relative',
  },
  recentRightFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 24,
  },
  recentWrap: {
    marginBottom: SPACING.md,
  },
  quickDialWrap: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.md,
  },
  quickDialSlot: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: RADIUS.pill,
  },
  quickDialNum: {
    fontFamily: FONTS.mono,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  quickDialDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  recentLabel: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    letterSpacing: 0.1,
    color: COLORS.inkMuted,
    paddingHorizontal: SPACING.lg,
    marginBottom: 8,
  },
  recentRow: {
    paddingHorizontal: SPACING.lg,
    gap: 10,
  },
  recentCard: {
    width: 72,
    alignItems: 'center',
    gap: 5,
  },
  recentArtWrap: {
    width: 72,
    height: 72,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  recentEqOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentTitle: {
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.inkMuted,
    textAlign: 'center',
    width: 72,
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
    fontSize: 19,
    color: COLORS.ink,
  },
  modalHint: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    marginBottom: 2,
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
    marginTop: 6,
  },
  modalGhostBtn: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    justifyContent: 'center',
  },
  modalGhostText: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.ink,
  },
  modalPrimaryBtn: {
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: RADIUS.pill,
    justifyContent: 'center',
  },
  modalPrimaryText: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.obsidian,
  },
  pageTitle: {
    fontFamily: FONTS.heading,
    fontSize: 31,
    letterSpacing: -0.7,
    color: COLORS.ink,
    lineHeight: 36,
  },
  searchOuter: {
    marginHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  recentSearchRow: {
    marginTop: 8,
  },
  recentSearchScroll: {
    gap: 6,
    alignItems: 'center',
  },
  recentSearchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  recentSearchText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
    maxWidth: 130,
  },
  recentSearchClear: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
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
    marginTop: 4,
    marginBottom: 12,
  },
  presetsRow: {
    paddingHorizontal: SPACING.lg,
    gap: 8,
    paddingBottom: SPACING.lg,
  },
  presetPill: {
    minHeight: 40,
    paddingHorizontal: 16,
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
