import React, { useMemo } from 'react';
import { ActivityIndicator, PanResponder, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { EqBars } from './EqBars';
import { GlassMarqueeBadge } from './GlassMarqueeBadge';
import { GlassPressable } from './GlassPressable';
import { StationArtwork } from './StationArtwork';

interface MiniPlayerProps {
  item: AudioItem;
  isPlaying: boolean;
  isBuffering: boolean;
  positionSec: number;
  durationSec: number;
  accent?: string;
  liveNowPlaying?: string | null;
  sleepMinutesLeft?: number;
  stopAfterTrack?: boolean;
  reduceMotion?: boolean;
  onExpand: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev?: () => void;
}

/**
 * Sleek detached dark floating bar (Apple Music style) with live EqBars,
 * swipe left/right skip gestures, crisp transport icons, and a thin progress hairline.
 */
export function MiniPlayer({
  item,
  isPlaying,
  isBuffering,
  positionSec,
  durationSec,
  accent = COLORS.primary,
  liveNowPlaying,
  sleepMinutesLeft = 0,
  stopAfterTrack = false,
  reduceMotion = false,
  onExpand,
  onTogglePlay,
  onNext,
  onPrev,
}: MiniPlayerProps) {
  const ratio = item.isLiveRadio
    ? 1
    : durationSec > 0
      ? Math.min(1, Math.max(0, positionSec / durationSec))
      : 0;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 22 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.4,
        onPanResponderRelease: (_, gs) => {
          if (gs.dx < -48) onNext();
          else if (gs.dx > 48 && onPrev) onPrev();
        },
      }),
    [onNext, onPrev]
  );

  return (
    <View style={styles.outer} {...panResponder.panHandlers}>
      <View style={styles.card}>
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(38, 38, 46, 0.94)', 'rgba(20, 20, 24, 0.97)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.32)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.topRim}
        />
        <View style={styles.inner}>
          <GlassPressable
            scaleTo={0.99}
            onPress={onExpand}
            containerStyle={styles.expandFlex}
            style={styles.expandRow}
            accessibilityRole="button"
            accessibilityLabel={`Open now playing: ${item.title}`}
          >
            <StationArtwork
              uri={item.artworkUrl}
              seed={item.id}
              title={item.title}
              isLiveRadio={item.isLiveRadio}
              size={42}
              borderRadius={8}
              cropBorder={item.isLiveRadio}
            />
            <View style={styles.textCol}>
              <Text numberOfLines={1} style={styles.title}>
                {item.title}
              </Text>
              <View style={styles.metaRow}>
                {isPlaying ? (
                  <EqBars
                    active
                    size="sm"
                    color={item.isLiveRadio ? COLORS.liveCoral : accent}
                    reduceMotion={reduceMotion}
                  />
                ) : item.isLiveRadio ? (
                  <View style={[styles.liveDot, { opacity: 0.45 }]} />
                ) : null}
                {item.isLiveRadio && liveNowPlaying ? (
                  <GlassMarqueeBadge
                    text={liveNowPlaying}
                    fadeColor="rgba(26, 26, 32, 0.96)"
                    textStyle={styles.subtitleMarquee}
                    reduceMotion={reduceMotion}
                  />
                ) : (
                  <Text numberOfLines={1} style={styles.subtitle}>
                    {item.isLiveRadio ? `Live · ${item.subtitle}` : item.subtitle}
                  </Text>
                )}
                {sleepMinutesLeft > 0 || stopAfterTrack ? (
                  <View style={styles.sleepBadge}>
                    <Ionicons name="moon" size={10} color={COLORS.liveCoral} />
                    <Text style={styles.sleepBadgeText}>
                      {sleepMinutesLeft > 0 ? `${sleepMinutesLeft}m` : 'End'}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          </GlassPressable>

          <View style={styles.controls}>
            <GlassPressable
              haptic
              scaleTo={0.88}
              onPress={onTogglePlay}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            >
              {isBuffering ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={23}
                  color={COLORS.primary}
                  style={isPlaying ? undefined : { marginLeft: 2 }}
                />
              )}
            </GlassPressable>
            <GlassPressable
              haptic
              scaleTo={0.88}
              onPress={onNext}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel="Next track or station"
            >
              <Ionicons name="play-skip-forward" size={20} color={COLORS.ink} />
            </GlassPressable>
          </View>
        </View>

        {/* Ultra-thin hairline indicator at the bottom */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(ratio * 1000) / 10}%`,
                backgroundColor: item.isLiveRadio
                  ? isPlaying
                    ? COLORS.liveCoral
                    : 'rgba(255, 255, 255, 0.25)'
                  : accent,
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 4,
    backgroundColor: 'transparent',
  },
  card: {
    position: 'relative',
    borderRadius: RADIUS.lg - 2,
    backgroundColor: COLORS.miniPlayerBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    zIndex: 2,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingLeft: 9,
    paddingRight: 6,
  },
  expandFlex: {
    flex: 1,
    minWidth: 0,
  },
  expandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    marginLeft: 11,
    paddingRight: SPACING.sm,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 14.5,
    color: COLORS.ink,
    lineHeight: 18.5,
    letterSpacing: -0.1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  liveDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: COLORS.liveCoral,
    flexShrink: 0,
  },
  subtitle: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  subtitleMarquee: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
  },
  sleepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.liveCoralSoft,
    flexShrink: 0,
  },
  sleepBadgeText: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    color: COLORS.liveCoral,
    fontVariant: ['tabular-nums'],
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    width: '100%',
  },
  progressFill: {
    height: 1.5,
  },
});
