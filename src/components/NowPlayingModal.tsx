import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  AudioItem,
  RepeatMode,
  SLEEP_PRESETS,
  SleepPreset,
} from '../types/audio';
import {
  COLORS,
  FONTS,
  MOTION,
  paletteForSeed,
  RADIUS,
  SPACING,
} from '../theme/tokens';
import { formatBitrate, formatSeconds } from '../utils/format';
import { isSafeArtworkUrl } from '../services/security';
import { GlassPressable } from './GlassPressable';
import { ProgressBar } from './ProgressBar';
import { StationArtwork } from './StationArtwork';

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
  sleepMinutesLeft: number;
  sleepPreset: SleepPreset;
  queueLength: number;
  errorMessage: string | null;
  reduceMotion?: boolean;
  onClose: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (targetSec: number) => void;
  onToggleFavorite: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onSelectSleep: (preset: SleepPreset) => void;
  onOpenQueue: () => void;
  onRetry: () => void;
}

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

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
  sleepMinutesLeft,
  sleepPreset,
  queueLength,
  errorMessage,
  reduceMotion = false,
  onClose,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onCycleRepeat,
  onSelectSleep,
  onOpenQueue,
  onRetry,
}: NowPlayingModalProps) {
  const translateY = useRef(new Animated.Value(SCREEN_H)).current;
  const opacity = useRef(new Animated.Value(0)).current;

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

  const artSize = Math.min(312, Math.max(220, SCREEN_W - 64));
  const [tintTop] = paletteForSeed(item.title || 'Rudra');
  const safeArt = item.artworkUrl && isSafeArtworkUrl(item.artworkUrl) ? item.artworkUrl : null;
  const streamMeta = formatBitrate(item.codec, item.bitrateKbps);
  const footnote = item.isLiveRadio
    ? streamMeta
    : [item.codec?.toUpperCase(), item.album].filter(Boolean).join(' · ');

  const nextSleep = () => {
    const idx = SLEEP_PRESETS.indexOf(sleepPreset);
    onSelectSleep(SLEEP_PRESETS[(idx + 1) % SLEEP_PRESETS.length]);
  };

  return (
    <Animated.View style={[styles.overlay, { opacity }]}>
      {/* Soft atmospheric backdrop */}
      <LinearGradient
        colors={[tintTop, '#121216', '#0B0B0D']}
        locations={[0, 0.56, 1]}
        style={StyleSheet.absoluteFill}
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
        colors={[
          'rgba(11, 11, 13, 0.28)',
          'rgba(11, 11, 13, 0.58)',
          'rgba(11, 11, 13, 0.90)',
          '#0B0B0D',
        ]}
        locations={[0, 0.42, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
        {/* Top bar */}
        <View style={styles.header}>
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

          <Text style={styles.headerLabel}>
            {item.isLiveRadio ? 'Radio' : 'Local Music'}
          </Text>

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

        <ScrollView
          contentContainerStyle={styles.scrollBody}
          showsVerticalScrollIndicator={false}
        >
          {/* Clean full-bleed square artwork — zero wrapper border */}
          <View style={styles.artStage}>
            <StationArtwork
              uri={item.artworkUrl}
              title={item.title}
              isLiveRadio={item.isLiveRadio}
              size={artSize}
              borderRadius={18}
              shadow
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
                    <View style={[styles.liveDot, !isPlaying ? { opacity: 0.35 } : null]} />
                  ) : null}
                  <Text numberOfLines={1} style={styles.subtitle}>
                    {item.subtitle}
                  </Text>
                </View>
              </View>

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

            {errorMessage ? (
              <GlassPressable
                haptic
                onPress={onRetry}
                style={styles.errorBanner}
                accessibilityRole="button"
                accessibilityLabel="Retry playback"
              >
                <Ionicons name="alert-circle-outline" size={16} color={COLORS.danger} />
                <Text numberOfLines={2} style={styles.errorText}>
                  {errorMessage}
                </Text>
                <Text style={styles.retryText}>Retry</Text>
              </GlassPressable>
            ) : null}
          </View>

          {/* Seek / Live hairline */}
          <View style={styles.progressWrap}>
            <ProgressBar
              positionSec={positionSec}
              durationSec={durationSec}
              isLiveRadio={item.isLiveRadio}
              onSeek={onSeek}
            />
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>
                {item.isLiveRadio
                  ? isBuffering
                    ? 'Connecting…'
                    : isPlaying
                      ? 'Live'
                      : 'Paused'
                  : formatSeconds(positionSec)}
              </Text>
              {!item.isLiveRadio && durationSec > 0 ? (
                <Text style={styles.timeText}>{formatSeconds(durationSec)}</Text>
              ) : null}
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
                color={shuffleEnabled ? COLORS.primary : COLORS.inkDim}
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

            <GlassPressable
              haptic
              scaleTo={0.92}
              onPress={onTogglePlay}
              style={styles.bigPlayBtn}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            >
              {isBuffering ? (
                <ActivityIndicator size="large" color={COLORS.obsidian} />
              ) : (
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={31}
                  color={COLORS.obsidian}
                  style={isPlaying ? undefined : { marginLeft: 3 }}
                />
              )}
            </GlassPressable>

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
              onPress={onCycleRepeat}
              style={styles.secondaryBtn}
              accessibilityRole="button"
              accessibilityLabel={`Repeat mode: ${repeatMode}`}
            >
              <Ionicons
                name="repeat"
                size={21}
                color={repeatMode !== 'off' ? COLORS.primary : COLORS.inkDim}
              />
              {repeatMode === 'one' ? (
                <Text style={styles.repeatOne}>1</Text>
              ) : null}
            </GlassPressable>
          </View>

          {/* Bottom uncluttered action bar */}
          <View style={styles.actionsRow}>
            <GlassPressable haptic onPress={nextSleep} style={styles.actionItem}>
              <Ionicons
                name="moon-outline"
                size={19}
                color={sleepMinutesLeft > 0 ? COLORS.liveCoral : COLORS.inkMuted}
              />
              <Text
                style={[
                  styles.actionLabel,
                  sleepMinutesLeft > 0 ? { color: COLORS.liveCoral } : null,
                ]}
              >
                {sleepMinutesLeft > 0 ? `${sleepMinutesLeft}m` : 'Sleep'}
              </Text>
            </GlassPressable>

            <GlassPressable haptic onPress={onOpenQueue} style={styles.actionItem}>
              <Ionicons name="albums-outline" size={19} color={COLORS.inkMuted} />
              <Text style={styles.actionLabel}>
                {queueLength > 0 ? `Queue · ${queueLength}` : 'Queue'}
              </Text>
            </GlassPressable>

            {item.isLiveRadio ? (
              <GlassPressable haptic onPress={onRetry} style={styles.actionItem}>
                <Ionicons name="refresh" size={19} color={COLORS.inkMuted} />
                <Text style={styles.actionLabel}>Reload</Text>
              </GlassPressable>
            ) : null}
          </View>

          {/* Quiet metadata footnote */}
          {footnote ? (
            <Text style={styles.footnote}>{footnote}</Text>
          ) : (
            <View style={{ height: 14 }} />
          )}
        </ScrollView>
      </Animated.View>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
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
    marginVertical: 20,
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
  heartBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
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
    fontSize: 11.5,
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
    top: 8,
    right: 8,
    fontFamily: FONTS.mono,
    fontSize: 8,
    color: COLORS.primary,
  },
  skipBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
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
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: 22,
    paddingVertical: 4,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  actionLabel: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  footnote: {
    textAlign: 'center',
    fontFamily: FONTS.body,
    fontSize: 11,
    color: COLORS.inkDim,
    letterSpacing: 0.25,
    fontVariant: ['tabular-nums'],
    marginTop: 8,
    marginBottom: 4,
  },
});
