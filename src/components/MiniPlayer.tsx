import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';
import { StationArtwork } from './StationArtwork';

interface MiniPlayerProps {
  item: AudioItem;
  isPlaying: boolean;
  isBuffering: boolean;
  positionSec: number;
  durationSec: number;
  onExpand: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
}

/**
 * Sleek detached dark floating bar (Apple Music style) with crisp white
 * transport icons and a subtle 1.5px hairline progress indicator at the bottom.
 */
export function MiniPlayer({
  item,
  isPlaying,
  isBuffering,
  positionSec,
  durationSec,
  onExpand,
  onTogglePlay,
  onNext,
}: MiniPlayerProps) {
  const ratio = item.isLiveRadio
    ? 1
    : durationSec > 0
      ? Math.min(1, Math.max(0, positionSec / durationSec))
      : 0;

  return (
    <View style={styles.outer}>
      <View style={styles.card}>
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
              title={item.title}
              isLiveRadio={item.isLiveRadio}
              size={42}
              borderRadius={8}
            />
            <View style={styles.textCol}>
              <Text numberOfLines={1} style={styles.title}>
                {item.title}
              </Text>
              <View style={styles.metaRow}>
                {item.isLiveRadio ? <View style={styles.liveDot} /> : null}
                <Text numberOfLines={1} style={styles.subtitle}>
                  {item.isLiveRadio ? `Live · ${item.subtitle}` : item.subtitle}
                </Text>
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
                  : COLORS.primary,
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
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 6,
    backgroundColor: COLORS.obsidian,
  },
  card: {
    borderRadius: RADIUS.lg - 2,
    backgroundColor: COLORS.miniPlayerBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.11)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 10,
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
