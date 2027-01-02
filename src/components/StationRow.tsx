import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, SPACING } from '../theme/tokens';
import { formatDurationMs } from '../utils/format';
import { EqBars } from './EqBars';
import { GlassPressable } from './GlassPressable';
import { StationArtwork } from './StationArtwork';

interface StationRowProps {
  item: AudioItem;
  isCurrent: boolean;
  isPlaying: boolean;
  isFavorite?: boolean;
  warning?: boolean;
  showDivider?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  onToggleFavorite?: () => void;
  onRemove?: () => void;
  trailingLabel?: string;
  accent?: string;
  reduceMotion?: boolean;
}

/**
 * Flat borderless editorial row (Apple Music / Tidal style) separated by a 0.5px
 * indented hairline divider — no boxy cards or repetitive codec badges.
 */
export const StationRow = React.memo(function StationRow({
  item,
  isCurrent,
  isPlaying,
  isFavorite = false,
  warning = false,
  showDivider = true,
  onPress,
  onLongPress,
  onToggleFavorite,
  onRemove,
  trailingLabel,
  accent = COLORS.primary,
  reduceMotion = false,
}: StationRowProps) {
  const durationText = !item.isLiveRadio
    ? trailingLabel ?? (item.durationMs ? formatDurationMs(item.durationMs) : '')
    : '';
  const isCustom = item.isLiveRadio && item.id.startsWith('custom:');

  return (
    <View>
      <GlassPressable
        haptic
        scaleTo={0.99}
        onPress={onPress}
        onLongPress={onLongPress}
        delayLongPress={360}
        style={[styles.row, isCurrent ? styles.rowActive : null]}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${item.subtitle}${isCurrent ? ', currently selected' : ''}`}
      >
        <View style={styles.artWrap}>
          <StationArtwork
            uri={item.artworkUrl}
            seed={item.id}
            title={item.title}
            isLiveRadio={item.isLiveRadio}
            size={52}
            borderRadius={10}
            cropBorder={item.isLiveRadio}
          />
          {isCurrent ? (
            <View style={styles.eqOverlay}>
              <EqBars
                active={isPlaying}
                size="sm"
                color={item.isLiveRadio ? COLORS.liveCoral : accent}
                reduceMotion={reduceMotion}
              />
            </View>
          ) : null}
        </View>

        <View style={styles.textCol}>
          <Text
            numberOfLines={1}
            style={[styles.title, isCurrent ? { color: accent } : null]}
          >
            {item.title}
          </Text>
          <View style={styles.subRow}>
            {item.isLiveRadio && isCurrent ? (
              <View style={styles.liveDot} />
            ) : warning ? (
              <View style={styles.warnDot} />
            ) : null}
            <Text numberOfLines={1} style={styles.subtitle}>
              {item.subtitle}
            </Text>
            {isCustom ? (
              <View style={styles.customTag}>
                <Text style={styles.customTagText}>CUSTOM</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.trailing}>
          {durationText ? (
            <Text numberOfLines={1} style={styles.durationText}>
              {durationText}
            </Text>
          ) : null}

          {onToggleFavorite ? (
            <GlassPressable
              haptic
              scaleTo={0.86}
              onPress={onToggleFavorite}
              hitSlop={6}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={19}
                color={isFavorite ? COLORS.liveCoral : COLORS.inkDim}
              />
            </GlassPressable>
          ) : null}

          {onRemove ? (
            <GlassPressable
              haptic
              scaleTo={0.86}
              onPress={onRemove}
              hitSlop={6}
              style={styles.iconBtn}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${item.title}`}
            >
              <Ionicons name="close" size={19} color={COLORS.inkDim} />
            </GlassPressable>
          ) : null}
        </View>
      </GlassPressable>
      {showDivider ? <View style={styles.divider} /> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 70,
    paddingVertical: 9,
    paddingHorizontal: SPACING.lg,
  },
  rowActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  artWrap: {
    position: 'relative',
    marginRight: 13,
  },
  eqOverlay: {
    position: 'absolute',
    inset: 0,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 0, 0, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
    minWidth: 0,
    paddingRight: SPACING.sm,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 15.5,
    color: COLORS.ink,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  titleActive: {
    color: COLORS.primary,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2.5,
    gap: 6,
  },
  liveDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: COLORS.liveCoral,
    flexShrink: 0,
  },
  warnDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
    backgroundColor: '#E5A93C',
    flexShrink: 0,
  },
  customTag: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.08)',
    flexShrink: 0,
  },
  customTagText: {
    fontFamily: FONTS.mono,
    fontSize: 8.5,
    letterSpacing: 0.4,
    color: COLORS.inkMuted,
  },
  subtitle: {
    flex: 1,
    fontFamily: FONTS.body,
    fontSize: 13,
    color: COLORS.inkMuted,
    lineHeight: 17,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    flexShrink: 0,
  },
  durationText: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
    marginRight: 4,
  },
  iconBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.hairline,
    marginLeft: 81, // SPACING.lg(16) + art(52) + margin(13)
    marginRight: SPACING.lg,
  },
});
