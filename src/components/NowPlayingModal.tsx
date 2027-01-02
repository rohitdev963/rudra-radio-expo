import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArtworkStyle,
  AudioItem,
  IcyLogEntry,
  PLAYBACK_RATES,
  PlayerThemeId,
  Playlist,
  RepeatMode,
  SLEEP_PRESETS,
  SleepPreset,
} from '../types/audio';
import {
  COLORS,
  FONTS,
  getThemeConfig,
  MOTION,
  RADIUS,
  SPACING,
} from '../theme/tokens';
import { formatBitrate, formatSeconds } from '../utils/format';
import { triggerSelectionHaptic } from '../utils/haptics';
import { isSafeArtworkUrl } from '../services/security';
import { useSafeAreaInsets } from '../context/SafeInsets';
import { ArtworkStage } from './ArtworkStage';
import { GlassButtonGroup } from './GlassButtonGroup';
import { GlassDialog } from './GlassDialog';
import { GlassMarqueeBadge } from './GlassMarqueeBadge';
import { GlassPressable } from './GlassPressable';
import { GlassSweep } from './GlassSweep';
import { GlassVolumeSlider } from './GlassVolumeSlider';
import { MorphPlayPause } from './MorphPlayPause';
import { PlayerBackdrop } from './PlayerBackdrop';
import { ProgressBar } from './ProgressBar';
import { RadialThemeRing } from './RadialThemeRing';
import { SlidingSegment } from './SlidingSegment';

interface NowPlayingModalProps {
  visible: boolean;
  item: AudioItem | null;
  isPlaying: boolean;
  isBuffering: boolean;
  isFavorite: boolean;
  positionSec: number;
  durationSec: number;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  playerTheme: PlayerThemeId;
  artworkStyle: ArtworkStyle;
  daylightMood: boolean;
  sleepMinutesLeft: number;
  sleepPreset: SleepPreset;
  queueLength: number;
  errorMessage: string | null;
  volume?: number;
  isMuted?: boolean;
  playbackRate?: number;
  liveNowPlaying?: string | null;
  icyHistory?: IcyLogEntry[];
  stopAfterTrack?: boolean;
  playlists?: Playlist[];
  reduceMotion?: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (targetSec: number) => void;
  onToggleFavorite: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onChangeArtworkStyle: (style: ArtworkStyle) => void;
  onChangeTheme?: (theme: PlayerThemeId) => void;
  onToggleDaylightMood?: (next: boolean) => void;
  onSelectSleep: (preset: SleepPreset) => void;
  onToggleStopAfterTrack?: (next: boolean) => void;
  onSetVolume?: (vol: number) => void;
  onToggleMute?: () => void;
  onSetPlaybackRate?: (rate: number) => void;
  onAddToPlaylist?: (playlistId: string, item: AudioItem) => void;
  onShare?: () => void;
  onShareText?: (text: string, title?: string) => void;
  onOpenQueue: () => void;
  onRetry: () => void;
}

/**
 * In-window full-screen Now Playing sheet (no separate Android Dialog window,
 * so Android 16 WindowInsets applied by MainActivity always protect top/bottom).
 */
export function NowPlayingModal({
  visible,
  item,
  isPlaying,
  isBuffering,
  isFavorite,
  positionSec,
  durationSec,
  shuffleEnabled,
  repeatMode,
  playerTheme,
  artworkStyle,
  daylightMood,
  sleepMinutesLeft,
  sleepPreset,
  queueLength,
  errorMessage,
  volume = 1,
  isMuted = false,
  playbackRate = 1,
  liveNowPlaying,
  icyHistory = [],
  stopAfterTrack = false,
  playlists = [],
  reduceMotion = false,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onCycleRepeat,
  onChangeArtworkStyle,
  onChangeTheme,
  onToggleDaylightMood,
  onSelectSleep,
  onToggleStopAfterTrack,
  onSetVolume,
  onToggleMute,
  onSetPlaybackRate,
  onAddToPlaylist,
  onShare,
  onShareText,
  onOpenQueue,
  onRetry,
}: NowPlayingModalProps) {
  const [plOpen, setPlOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [themeRingOpen, setThemeRingOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const { width: winW } = useWindowDimensions();
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const livePulse = useRef(new Animated.Value(0.45)).current;
  const ringSpin = useRef(new Animated.Value(0)).current;
  const artSwipeX = useRef(new Animated.Value(0)).current;

  const artPanResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 16 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.4,
        onPanResponderMove: (_, gs) => {
          if (!reduceMotion) {
            artSwipeX.setValue(Math.max(-96, Math.min(96, gs.dx * 0.7)));
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dx < -60) {
            triggerSelectionHaptic();
            onNext();
          } else if (gs.dx > 60) {
            triggerSelectionHaptic();
            onPrev();
          }
          Animated.spring(artSwipeX, {
            toValue: 0,
            tension: 240,
            friction: 20,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(artSwipeX, {
            toValue: 0,
            tension: 240,
            friction: 20,
            useNativeDriver: true,
          }).start();
        },
      }),
    [artSwipeX, onNext, onPrev, reduceMotion]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 14 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.4,
        onPanResponderMove: (_, gs) => {
          if (gs.dy > 0) translateY.setValue(gs.dy);
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 95 || gs.vy > 0.85) {
            onClose();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              useNativeDriver: true,
              bounciness: 4,
            }).start();
          }
        },
      }),
    [onClose, translateY]
  );

  useEffect(() => {
    if (!visible) setThemeRingOpen(false);
  }, [visible]);

  useEffect(() => {
    if (!visible || !item?.isLiveRadio || !isPlaying || reduceMotion) {
      livePulse.stopAnimation();
      livePulse.setValue(isPlaying ? 0.78 : 0.35);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(livePulse, { toValue: 0.38, duration: 1100, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying, item?.isLiveRadio, livePulse, reduceMotion, visible]);

  // Border-spin halo around the main Play/Pause button (crisp while buffering, calm while playing)
  useEffect(() => {
    if (!visible || reduceMotion || (!isBuffering && !isPlaying)) {
      ringSpin.stopAnimation();
      return;
    }
    ringSpin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(ringSpin, {
        toValue: 1,
        duration: isBuffering ? 900 : 4200,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [isBuffering, isPlaying, reduceMotion, ringSpin, visible]);

  useEffect(() => {
    if (visible) {
      translateY.setValue(reduceMotion ? 0 : 48);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: reduceMotion ? 110 : MOTION.sheetMs,
          easing: MOTION.easeDrawer,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: reduceMotion ? 90 : 200,
          easing: MOTION.easeOut,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, reduceMotion, translateY, opacity]);

  if (!visible || !item) return null;

  const artSize = Math.min(292, Math.max(216, winW - 76));
  const themeCfg = getThemeConfig(playerTheme);
  const safeArt = item.artworkUrl && isSafeArtworkUrl(item.artworkUrl) ? item.artworkUrl : null;
  const streamMeta = formatBitrate(item.codec, item.bitrateKbps);
  const footnote = item.isLiveRadio
    ? null
    : [item.codec?.toUpperCase(), item.album].filter(Boolean).join(' · ');

  const nextSleep = () => {
    const idx = SLEEP_PRESETS.indexOf(sleepPreset);
    onSelectSleep(SLEEP_PRESETS[(idx + 1) % SLEEP_PRESETS.length]);
  };

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      <PlayerBackdrop
        themeId={playerTheme}
        daylightMood={daylightMood}
        reduceMotion={reduceMotion}
        animate={visible}
      />
      {safeArt ? (
        <Image
          source={{ uri: safeArt }}
          style={styles.blurredBg}
          blurRadius={48}
          resizeMode="cover"
        />
      ) : null}
      <LinearGradient
        colors={
          daylightMood
            ? ['rgba(15, 28, 44, 0.22)', 'rgba(15, 28, 44, 0.56)', 'rgba(15, 28, 44, 0.88)']
            : ['rgba(11, 11, 13, 0.26)', 'rgba(11, 11, 13, 0.56)', 'rgba(11, 11, 13, 0.88)']
        }
        locations={[0, 0.48, 1]}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View
        style={[
          styles.sheet,
          {
            paddingTop: insets.top + 8,
            paddingBottom: Math.max(14, insets.bottom + 14),
            transform: [{ translateY }],
          },
        ]}
      >
        {/* Top bar (also drag-down handle) */}
        <View style={styles.headerWrap} {...panResponder.panHandlers}>
          <View style={styles.grabHandle} />
          <View style={styles.header}>
            <View style={styles.headerSideLeft}>
              <GlassPressable
                haptic
                scaleTo={0.9}
                onPress={onClose}
                style={styles.headerBtn}
                accessibilityRole="button"
                accessibilityLabel="Close now playing"
              >
                <Ionicons name="chevron-down" size={26} color={COLORS.ink} />
              </GlassPressable>
            </View>

            <Text style={styles.headerLabel}>
              {item.isLiveRadio ? 'Radio' : 'Local Music'}
            </Text>

            <View style={styles.headerSideRight}>
              {onChangeTheme ? (
                <GlassPressable
                  haptic
                  scaleTo={0.88}
                  hitSlop={6}
                  onPress={() => setThemeRingOpen((o) => !o)}
                  style={[
                    styles.themeOrbBtn,
                    { borderColor: `${themeCfg.accent}88` },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Open live theme ring menu"
                >
                  <Ionicons
                    name={themeRingOpen ? 'close' : 'color-palette-outline'}
                    size={18}
                    color={themeCfg.accent}
                  />
                </GlassPressable>
              ) : null}

              <GlassPressable
                haptic
                scaleTo={0.9}
                onPress={onOpenQueue}
                style={styles.headerBtn}
                accessibilityRole="button"
                accessibilityLabel={`Open queue, ${queueLength} items`}
              >
                <Ionicons name="list" size={23} color={COLORS.ink} />
              </GlassPressable>
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* Switchable Cover / Spinning Vinyl / Retro Cassette stage (swipe left/right to skip) */}
          <View style={styles.artStage}>
            <Animated.View
              style={{
                transform: [
                  { translateX: artSwipeX },
                  {
                    rotate: artSwipeX.interpolate({
                      inputRange: [-96, 0, 96],
                      outputRange: ['-4.5deg', '0deg', '4.5deg'],
                      extrapolate: 'clamp',
                    }),
                  },
                ],
              }}
              {...artPanResponder.panHandlers}
            >
              <ArtworkStage
                styleMode={artworkStyle}
                uri={item.artworkUrl}
                seed={item.id}
                title={item.title}
                subtitle={item.subtitle}
                codec={item.codec}
                bitrateKbps={item.bitrateKbps}
                isLiveRadio={item.isLiveRadio}
                isPlaying={isPlaying}
                accent={themeCfg.accent}
                size={artSize}
                reduceMotion={reduceMotion}
              />
            </Animated.View>
            <SlidingSegment<ArtworkStyle>
              compact
              options={[
                { id: 'cover', label: 'Cover', metal: 'silver', accessibilityLabel: 'Artwork style Cover' },
                { id: 'vinyl', label: 'Vinyl', metal: 'gold', accessibilityLabel: 'Artwork style Vinyl' },
                { id: 'cassette', label: 'Cassette', metal: 'platinum', accessibilityLabel: 'Artwork style Cassette' },
              ]}
              value={artworkStyle}
              onChange={onChangeArtworkStyle}
              accent={themeCfg.accent}
              reduceMotion={reduceMotion}
              style={styles.styleSwitchRow}
            />
          </View>

          {/* Title, subtitle & heart */}
          <View style={styles.infoBlock}>
            <View style={styles.titleRow}>
              <View style={styles.titleCol}>
                <Text numberOfLines={2} style={styles.title}>
                  {item.title}
                </Text>
                <View style={styles.subtitleRow}>
                  {item.isLiveRadio ? (
                    <View
                      style={[
                        styles.liveDot,
                        isBuffering
                          ? { backgroundColor: COLORS.inkMuted, opacity: 0.7 }
                          : !isPlaying
                            ? { opacity: 0.35 }
                            : null,
                      ]}
                    />
                  ) : null}
                  {item.isLiveRadio && liveNowPlaying ? (
                    <GlassMarqueeBadge
                      text={liveNowPlaying}
                      textStyle={styles.subtitleMarquee}
                      reduceMotion={reduceMotion}
                    />
                  ) : (
                    <Text numberOfLines={1} style={styles.subtitle}>
                      {item.subtitle}
                    </Text>
                  )}
                </View>
                {item.isLiveRadio && liveNowPlaying ? (
                  <Text numberOfLines={1} style={styles.icyStationHint}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>

              <View style={styles.titleActions}>
                {onShare ? (
                  <GlassPressable
                    haptic
                    scaleTo={0.86}
                    onPress={onShare}
                    style={styles.heartBtn}
                    accessibilityRole="button"
                    accessibilityLabel={item.isLiveRadio ? 'Share station' : 'Share track info'}
                  >
                    <Ionicons name="share-outline" size={20} color={COLORS.inkMuted} />
                  </GlassPressable>
                ) : null}
                {item.isLiveRadio ? (
                  <GlassPressable
                    haptic
                    scaleTo={0.86}
                    onPress={onToggleFavorite}
                    style={styles.heartBtn}
                    accessibilityRole="button"
                    accessibilityLabel={isFavorite ? 'Remove from library' : 'Save to library'}
                  >
                    <Ionicons
                      name={isFavorite ? 'heart' : 'heart-outline'}
                      size={24}
                      color={isFavorite ? COLORS.liveCoral : COLORS.inkMuted}
                    />
                  </GlassPressable>
                ) : null}
              </View>
            </View>

            {errorMessage ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.danger} />
                <Text numberOfLines={2} style={styles.errorText}>
                  {errorMessage}
                </Text>
                <GlassPressable
                  haptic
                  hitSlop={4}
                  onPress={onRetry}
                  style={styles.errorActionPill}
                  accessibilityRole="button"
                  accessibilityLabel="Retry playback"
                >
                  <Text style={styles.retryText}>Retry</Text>
                </GlassPressable>
                {item.isLiveRadio && queueLength > 1 ? (
                  <GlassPressable
                    haptic
                    hitSlop={4}
                    onPress={onNext}
                    style={styles.errorNextPill}
                    accessibilityRole="button"
                    accessibilityLabel="Skip to next station"
                  >
                    <Text style={styles.errorNextText}>Next</Text>
                  </GlassPressable>
                ) : null}
              </View>
            ) : null}
          </View>

          {/* Seek / Pulsing Live hairline */}
          <View style={styles.progressWrap}>
            {item.isLiveRadio ? (
              <View style={styles.liveLineTrack}>
                <Animated.View
                  style={[
                    styles.liveLineFill,
                    {
                      backgroundColor: isPlaying ? COLORS.liveCoral : 'rgba(255,255,255,0.28)',
                      opacity: livePulse,
                    },
                  ]}
                />
              </View>
            ) : (
              <ProgressBar
                positionSec={positionSec}
                durationSec={durationSec}
                isLiveRadio={false}
                onSeek={onSeek}
              />
            )}
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>
                {item.isLiveRadio
                  ? isBuffering
                    ? 'Connecting…'
                    : isPlaying
                      ? '● Live stream'
                      : 'Paused'
                  : formatSeconds(positionSec)}
              </Text>
              {!item.isLiveRadio && durationSec > 0 ? (
                <GlassPressable
                  haptic
                  hitSlop={6}
                  onPress={() => setInfoOpen(true)}
                  style={styles.metaInfoBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Open track info and stop-after-track option"
                >
                  <Ionicons name="information-circle-outline" size={14} color={COLORS.inkDim} />
                  <Text style={styles.timeText}>{formatSeconds(durationSec)}</Text>
                </GlassPressable>
              ) : (
                <GlassPressable
                  haptic
                  hitSlop={6}
                  onPress={() => setInfoOpen(true)}
                  style={styles.metaInfoBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Open stream info and recently heard songs"
                >
                  <Ionicons name="information-circle-outline" size={14} color={COLORS.inkDim} />
                  <Text style={styles.timeText}>
                    {streamMeta || (icyHistory.length > 0 ? `Heard (${icyHistory.length})` : 'Info')}
                  </Text>
                </GlassPressable>
              )}
            </View>
          </View>

          {/* Main transport */}
          <View style={styles.transport}>
            <GlassPressable
              haptic
              scaleTo={0.9}
              onPress={onToggleShuffle}
              style={styles.secondaryBtn}
              accessibilityRole="button"
              accessibilityLabel={shuffleEnabled ? 'Disable shuffle' : 'Enable shuffle'}
            >
              <Ionicons
                name="shuffle"
                size={21}
                color={shuffleEnabled ? themeCfg.accent : COLORS.inkDim}
              />
            </GlassPressable>

            <GlassPressable
              haptic
              scaleTo={0.9}
              onPress={onPrev}
              style={styles.skipBtn}
              accessibilityRole="button"
              accessibilityLabel="Previous"
            >
              <Ionicons name="play-skip-back" size={30} color={COLORS.primary} />
            </GlassPressable>

            <View style={styles.bigPlayWrap}>
              {isBuffering || isPlaying ? (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.bigPlayRing,
                    {
                      borderTopColor: isBuffering ? themeCfg.accent : `${themeCfg.accent}88`,
                      borderRightColor: isBuffering ? `${themeCfg.accent}99` : `${themeCfg.accent}22`,
                      opacity: isBuffering ? 1 : 0.45,
                      transform: [
                        {
                          rotate: ringSpin.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0deg', '360deg'],
                          }),
                        },
                      ],
                    },
                  ]}
                />
              ) : null}
              <GlassPressable
                haptic
                scaleTo={0.92}
                onPress={onTogglePlay}
                style={[styles.bigPlayBtn, { backgroundColor: themeCfg.accent }]}
                accessibilityRole="button"
                accessibilityLabel={isBuffering ? 'Connecting' : isPlaying ? 'Pause' : 'Play'}
              >
                <MorphPlayPause
                  isPlaying={isPlaying}
                  color={COLORS.obsidian}
                  size={28}
                  reduceMotion={reduceMotion}
                />
              </GlassPressable>
            </View>

            <GlassPressable
              haptic
              scaleTo={0.9}
              onPress={onNext}
              style={styles.skipBtn}
              accessibilityRole="button"
              accessibilityLabel="Next"
            >
              <Ionicons name="play-skip-forward" size={30} color={COLORS.primary} />
            </GlassPressable>

            <GlassPressable
              haptic
              scaleTo={0.9}
              onPress={item.isLiveRadio ? undefined : onCycleRepeat}
              style={[styles.secondaryBtn, item.isLiveRadio ? { opacity: 0.28 } : null]}
              accessibilityRole="button"
              accessibilityState={{ disabled: item.isLiveRadio }}
              accessibilityLabel={item.isLiveRadio ? 'Repeat unavailable for live radio' : `Repeat mode: ${repeatMode}`}
            >
              <Ionicons
                name="repeat"
                size={21}
                color={!item.isLiveRadio && repeatMode !== 'off' ? themeCfg.accent : COLORS.inkDim}
              />
              {!item.isLiveRadio && repeatMode === 'one' ? (
                <Text style={[styles.repeatOne, { color: themeCfg.accent }]}>1</Text>
              ) : null}
            </GlassPressable>
          </View>

          {/* Compact Volume & Mute strip */}
          <View style={styles.volumeRow}>
            <GlassPressable
              haptic
              hitSlop={4}
              onPress={onToggleMute}
              style={styles.volIconBtn}
              accessibilityRole="button"
              accessibilityLabel={isMuted || volume <= 0.01 ? 'Unmute audio' : 'Mute audio'}
            >
              <Ionicons
                name={isMuted || volume <= 0.01 ? 'volume-mute' : volume < 0.5 ? 'volume-low' : 'volume-high'}
                size={18}
                color={isMuted ? COLORS.danger : COLORS.inkMuted}
              />
            </GlassPressable>
            <GlassVolumeSlider
              value={volume}
              isMuted={isMuted}
              accent={themeCfg.accent}
              reduceMotion={reduceMotion}
              onChange={(lvl) => onSetVolume?.(lvl)}
            />
            {!item.isLiveRadio && onSetPlaybackRate ? (
              <GlassPressable
                haptic
                hitSlop={6}
                scaleTo={0.92}
                onPress={() => {
                  const idx = PLAYBACK_RATES.indexOf(playbackRate);
                  onSetPlaybackRate(PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length]);
                }}
                style={styles.speedPill}
                accessibilityRole="button"
                accessibilityLabel={`Playback speed ${playbackRate}x, tap to change`}
              >
                <Text style={styles.speedText}>{playbackRate}×</Text>
              </GlassPressable>
            ) : null}
          </View>

          {/* Bottom uncluttered single-body glass action bar */}
          <GlassButtonGroup fullWidth style={styles.actionsGroup}>
            {!item.isLiveRadio ? (
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={() => onSeek(Math.max(0, positionSec - 15))}
                style={styles.actionItem}
                accessibilityRole="button"
                accessibilityLabel="Seek back 15 seconds"
              >
                <Ionicons name="play-back-outline" size={18} color={COLORS.inkMuted} />
                <Text style={styles.actionLabel}>-15s</Text>
              </GlassPressable>
            ) : null}

            <GlassPressable
              haptic
              onPress={nextSleep}
              style={styles.actionItem}
              accessibilityRole="button"
              accessibilityLabel={
                sleepMinutesLeft > 0
                  ? `Sleep timer ${sleepMinutesLeft} minutes left`
                  : stopAfterTrack
                    ? 'Sleep timer set to end of track'
                    : 'Set sleep timer'
              }
            >
              <Ionicons
                name="moon-outline"
                size={19}
                color={sleepMinutesLeft > 0 || stopAfterTrack ? COLORS.liveCoral : COLORS.inkMuted}
              />
              <Text
                style={[
                  styles.actionLabel,
                  sleepMinutesLeft > 0 || stopAfterTrack ? { color: COLORS.liveCoral } : null,
                ]}
              >
                {sleepMinutesLeft > 0 ? `${sleepMinutesLeft}m` : stopAfterTrack ? 'End' : 'Sleep'}
              </Text>
            </GlassPressable>

            <GlassPressable
              haptic
              onPress={() => setPlOpen(true)}
              style={styles.actionItem}
              accessibilityRole="button"
              accessibilityLabel="Add current item to playlist"
            >
              <Ionicons name="add-circle-outline" size={19} color={COLORS.inkMuted} />
              <Text style={styles.actionLabel}>List</Text>
            </GlassPressable>

            <GlassPressable
              haptic
              onPress={onOpenQueue}
              style={styles.actionItem}
              accessibilityRole="button"
              accessibilityLabel={`Open queue, ${queueLength} items`}
            >
              <Ionicons name="albums-outline" size={19} color={COLORS.inkMuted} />
              <Text style={styles.actionLabel}>
                {queueLength > 0 ? `${queueLength}` : 'Queue'}
              </Text>
            </GlassPressable>

            {item.isLiveRadio ? (
              <GlassPressable
                haptic
                onPress={onRetry}
                style={styles.actionItem}
                accessibilityRole="button"
                accessibilityLabel="Reload live radio stream"
              >
                <Ionicons name="refresh" size={19} color={COLORS.inkMuted} />
                <Text style={styles.actionLabel}>Reload</Text>
              </GlassPressable>
            ) : (
              <GlassPressable
                haptic
                hitSlop={4}
                onPress={() => onSeek(durationSec > 0 ? Math.min(durationSec, positionSec + 15) : positionSec + 15)}
                style={styles.actionItem}
                accessibilityRole="button"
                accessibilityLabel="Seek forward 15 seconds"
              >
                <Text style={styles.actionLabel}>+15s</Text>
                <Ionicons name="play-forward-outline" size={18} color={COLORS.inkMuted} />
              </GlassPressable>
            )}
          </GlassButtonGroup>

          <GlassDialog
            visible={plOpen}
            onClose={() => setPlOpen(false)}
            reduceMotion={reduceMotion}
            accessibilityCloseLabel="Close playlist picker"
          >
            <Text style={styles.plTitle}>Add to Playlist</Text>
            {playlists.length === 0 ? (
              <Text style={styles.plEmpty}>Create a playlist in Library → Lists first.</Text>
            ) : (
              <ScrollView style={{ maxHeight: 300 }} showsVerticalScrollIndicator={false}>
                {playlists.map((pl) => (
                  <GlassPressable
                    key={pl.id}
                    haptic
                    onPress={() => {
                      onAddToPlaylist?.(pl.id, item);
                      setPlOpen(false);
                    }}
                    style={styles.plRow}
                    accessibilityRole="button"
                    accessibilityLabel={`Add to playlist ${pl.name}`}
                  >
                    <Ionicons name="albums-outline" size={18} color={COLORS.inkMuted} />
                    <Text numberOfLines={1} style={styles.plName}>{pl.name}</Text>
                    <Text style={styles.plCount}>{pl.items.length}</Text>
                  </GlassPressable>
                ))}
              </ScrollView>
            )}
            <GlassPressable
              haptic
              hitSlop={4}
              onPress={() => setPlOpen(false)}
              style={styles.plCloseBtn}
              accessibilityRole="button"
              accessibilityLabel="Close playlist picker"
            >
              <Text style={styles.plCloseText}>Close</Text>
            </GlassPressable>
          </GlassDialog>

          <GlassDialog
            visible={infoOpen}
            onClose={() => setInfoOpen(false)}
            reduceMotion={reduceMotion}
            accessibilityCloseLabel="Close stream info"
          >
            <Text style={styles.plTitle}>
              {item.isLiveRadio ? 'Stream Info & Song Log' : 'Track Info'}
            </Text>
            <View style={styles.infoMetaGrid}>
              <Text style={styles.infoMetaRow}>{`Title: ${item.title}`}</Text>
              {item.country ? <Text style={styles.infoMetaRow}>{`Country: ${item.country}`}</Text> : null}
              {item.tags ? <Text style={styles.infoMetaRow}>{`Tags: ${item.tags}`}</Text> : null}
              {streamMeta ? <Text style={styles.infoMetaRow}>{`Quality: ${streamMeta}`}</Text> : null}
              {item.isLiveRadio ? (
                <Text numberOfLines={1} style={styles.infoMetaRow}>
                  {`Host: ${(() => {
                    try {
                      return new URL(item.streamUrl).hostname;
                    } catch {
                      return 'HTTPS stream';
                    }
                  })()}`}
                </Text>
              ) : null}
            </View>

            {!item.isLiveRadio && onToggleStopAfterTrack ? (
              <GlassPressable
                haptic
                onPress={() => {
                  onToggleStopAfterTrack(!stopAfterTrack);
                  setInfoOpen(false);
                }}
                style={[styles.plRow, { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: COLORS.hairline }]}
                accessibilityRole="button"
                accessibilityLabel="Stop after current track"
              >
                <Ionicons
                  name={stopAfterTrack ? 'moon' : 'moon-outline'}
                  size={18}
                  color={stopAfterTrack ? COLORS.liveCoral : COLORS.inkMuted}
                />
                <Text style={styles.plName}>
                  {stopAfterTrack ? 'Stop after this track (ON)' : 'Stop after this track'}
                </Text>
              </GlassPressable>
            ) : null}

            {item.isLiveRadio ? (
              <>
                <Text style={[styles.infoSubHead, { marginTop: 8 }]}>
                  Recently heard on radio
                </Text>
                {icyHistory.length === 0 ? (
                  <Text style={styles.plEmpty}>
                    Song titles appear here as stations send live ICY metadata.
                  </Text>
                ) : (
                  <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
                    {icyHistory.map((entry, idx) => (
                      <View key={`${entry.at}:${idx}`} style={styles.plRow}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={styles.plName}>
                            {entry.title}
                          </Text>
                          <Text numberOfLines={1} style={styles.plCount}>
                            {entry.stationTitle}
                          </Text>
                        </View>
                        {onShareText ? (
                          <GlassPressable
                            haptic
                            hitSlop={6}
                            onPress={() => onShareText(`${entry.title}\nvia ${entry.stationTitle}`, entry.title)}
                            style={styles.icyShareBtn}
                            accessibilityRole="button"
                            accessibilityLabel={`Share song ${entry.title}`}
                          >
                            <Ionicons name="share-outline" size={16} color={COLORS.inkMuted} />
                          </GlassPressable>
                        ) : null}
                      </View>
                    ))}
                  </ScrollView>
                )}
              </>
            ) : null}

            <GlassPressable
              haptic
              hitSlop={4}
              onPress={() => setInfoOpen(false)}
              style={styles.plCloseBtn}
              accessibilityRole="button"
              accessibilityLabel="Close info dialog"
            >
              <Text style={styles.plCloseText}>Close</Text>
            </GlassPressable>
          </GlassDialog>

          {/* Quiet metadata footnote */}
          {footnote ? (
            <Text style={styles.footnote}>{footnote}</Text>
          ) : (
            <View style={{ height: 14 }} />
          )}
        </ScrollView>
      </Animated.View>

      {onChangeTheme ? (
        <RadialThemeRing
          visible={themeRingOpen}
          activeTheme={playerTheme}
          daylightMood={daylightMood}
          reduceMotion={reduceMotion}
          onSelectTheme={onChangeTheme}
          onToggleDaylightMood={onToggleDaylightMood}
          onClose={() => setThemeRingOpen(false)}
        />
      ) : null}

      <GlassSweep
        triggerKey={playerTheme}
        color={themeCfg.accent}
        reduceMotion={reduceMotion}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    inset: 0,
    zIndex: 20,
    elevation: 24,
    backgroundColor: COLORS.obsidian,
  },
  blurredBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.28,
  },
  sheet: {
    flex: 1,
    paddingHorizontal: SPACING.xl + 4,
    paddingTop: 8,
    paddingBottom: 14,
  },
  headerWrap: {
    marginBottom: 8,
  },
  grabHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSideLeft: {
    minWidth: 84,
    alignItems: 'flex-start',
  },
  headerSideRight: {
    minWidth: 84,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  themeOrbBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLabel: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    letterSpacing: 0.2,
  },
  scrollBody: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  artStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 14,
  },
  styleSwitchRow: {
    marginTop: 14,
  },
  liveLineTrack: {
    height: 2,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    marginBottom: 8,
  },
  liveLineFill: {
    height: 2,
    width: '100%',
  },
  infoBlock: {
    marginTop: 4,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 23,
    lineHeight: 28,
    letterSpacing: -0.45,
    color: COLORS.ink,
  },
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.liveCoral,
  },
  subtitle: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.inkMuted,
  },
  subtitleMarquee: {
    fontFamily: FONTS.body,
    fontSize: 15,
    color: COLORS.inkMuted,
  },
  titleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  heartBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: SPACING.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.dangerSoft,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  retryText: {
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    color: COLORS.danger,
  },
  errorActionPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,107,107,0.18)',
  },
  errorNextPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  errorNextText: {
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  metaInfoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoMetaGrid: {
    gap: 4,
    paddingBottom: 6,
  },
  infoMetaRow: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  infoSubHead: {
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    color: COLORS.ink,
  },
  icyShareBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  progressWrap: {
    marginTop: 18,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -2,
  },
  timeText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    paddingHorizontal: 2,
  },
  secondaryBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  repeatOne: {
    position: 'absolute',
    top: 6,
    right: 6,
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.primary,
  },
  skipBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigPlayWrap: {
    width: 82,
    height: 82,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bigPlayRing: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2.5,
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  bigPlayBtn: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  actionsGroup: {
    marginTop: 22,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 6,
  },
  actionLabel: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  footnote: {
    textAlign: 'center',
    fontFamily: FONTS.body,
    fontSize: 11.5,
    color: COLORS.inkDim,
    letterSpacing: 0.25,
    fontVariant: ['tabular-nums'],
    marginTop: 8,
    marginBottom: 4,
  },
  icyStationHint: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkDim,
    marginTop: 2,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
  },
  volIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedPill: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedText: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.ink,
  },
  plScrim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  plCard: {
    backgroundColor: '#17171C',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: SPACING.lg,
    gap: 8,
  },
  plTitle: {
    fontFamily: FONTS.heading,
    fontSize: 17,
    color: COLORS.ink,
    marginBottom: 4,
  },
  plEmpty: {
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
    paddingVertical: 12,
  },
  plRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.hairline,
  },
  plName: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  plCount: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkDim,
  },
  plCloseBtn: {
    alignSelf: 'flex-end',
    minHeight: 42,
    paddingHorizontal: 18,
    marginTop: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  plCloseText: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: COLORS.ink,
  },
});
