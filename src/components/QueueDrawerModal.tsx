import React, { useEffect, useRef } from 'react';
import {
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, MOTION, RADIUS, SPACING } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';
import { StationArtwork } from './StationArtwork';

interface QueueDrawerModalProps {
  visible: boolean;
  queue: AudioItem[];
  currentId?: string;
  accent?: string;
  reduceMotion?: boolean;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
  onRemoveIndex: (index: number) => void;
  onMoveIndex?: (fromIndex: number, toIndex: number) => void;
  onClearQueue: () => void;
}

/**
 * In-window slide-up queue sheet (respects MainActivity WindowInsets cleanly).
 */
export function QueueDrawerModal({
  visible,
  queue,
  currentId,
  accent = COLORS.primary,
  reduceMotion = false,
  onClose,
  onSelectIndex,
  onRemoveIndex,
  onMoveIndex,
  onClearQueue,
}: QueueDrawerModalProps) {
  const { height: winH } = useWindowDimensions();
  const translateY = useRef(new Animated.Value(winH * 0.65)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      translateY.setValue(reduceMotion ? 0 : 64);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: reduceMotion ? 110 : MOTION.drawerMs,
          easing: MOTION.easeDrawer,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: reduceMotion ? 90 : 180,
          easing: MOTION.easeOut,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, reduceMotion, translateY, opacity]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.scrim, { opacity }]}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss queue" />
      <Animated.View style={[styles.drawer, { maxHeight: winH * 0.72, transform: [{ translateY }] }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Up Next</Text>
            <Text style={styles.count}>
              {queue.length} {queue.length === 1 ? 'item' : 'items'}
            </Text>
          </View>
          <View style={styles.headerActions}>
            {queue.length > 0 ? (
              <GlassPressable
                haptic
                onPress={onClearQueue}
                style={styles.clearBtn}
                accessibilityRole="button"
                accessibilityLabel="Clear queue"
              >
                <Text style={styles.clearText}>Clear</Text>
              </GlassPressable>
            ) : null}
            <GlassPressable
              haptic
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close queue"
            >
              <Ionicons name="close" size={22} color={COLORS.ink} />
            </GlassPressable>
          </View>
        </View>

        {queue.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="albums-outline" size={34} color={COLORS.inkDim} />
            <Text style={styles.emptyText}>Your queue is empty</Text>
          </View>
        ) : (
          <FlatList
            data={queue}
            keyExtractor={(item, idx) => `${item.id}:${idx}`}
            contentContainerStyle={styles.listContent}
            initialNumToRender={12}
            maxToRenderPerBatch={12}
            windowSize={5}
            removeClippedSubviews
            renderItem={({ item, index }) => {
              const isCurrent = item.id === currentId;
              return (
                <View>
                  <View style={[styles.row, isCurrent ? styles.rowActive : null]}>
                    <GlassPressable
                      haptic
                      scaleTo={0.99}
                      onPress={() => onSelectIndex(index)}
                      containerStyle={styles.rowTapFlex}
                      style={styles.rowTap}
                      accessibilityRole="button"
                      accessibilityLabel={`Play ${item.title}${isCurrent ? ', currently playing' : ''}`}
                    >
                      <Text style={styles.indexText}>{index + 1}</Text>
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
                        <Text
                          numberOfLines={1}
                          style={[styles.itemTitle, isCurrent ? { color: accent } : null]}
                        >
                          {item.title}
                        </Text>
                        <Text numberOfLines={1} style={styles.itemSub}>
                          {isCurrent ? 'Playing · ' : ''}
                          {item.subtitle}
                        </Text>
                      </View>
                    </GlassPressable>
                    {onMoveIndex && queue.length > 1 ? (
                      <View style={styles.moveCol}>
                        <GlassPressable
                          haptic
                          disabled={index === 0}
                          scaleTo={0.85}
                          onPress={() => onMoveIndex(index, index - 1)}
                          style={styles.moveBtn}
                          accessibilityRole="button"
                          accessibilityLabel={`Move ${item.title} up`}
                        >
                          <Ionicons name="chevron-up" size={16} color={COLORS.inkMuted} />
                        </GlassPressable>
                        <GlassPressable
                          haptic
                          disabled={index === queue.length - 1}
                          scaleTo={0.85}
                          onPress={() => onMoveIndex(index, index + 1)}
                          style={styles.moveBtn}
                          accessibilityRole="button"
                          accessibilityLabel={`Move ${item.title} down`}
                        >
                          <Ionicons name="chevron-down" size={16} color={COLORS.inkMuted} />
                        </GlassPressable>
                      </View>
                    ) : null}
                    <GlassPressable
                      haptic
                      scaleTo={0.86}
                      onPress={() => onRemoveIndex(index)}
                      style={styles.removeBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${item.title} from queue`}
                    >
                      <Ionicons name="close" size={18} color={COLORS.inkDim} />
                    </GlassPressable>
                  </View>
                  <View style={styles.divider} />
                </View>
              );
            }}
          />
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    inset: 0,
    zIndex: 30,
    elevation: 36,
    backgroundColor: COLORS.backdropScrim,
    justifyContent: 'flex-end',
  },
  drawer: {
    minHeight: 280,
    backgroundColor: COLORS.sheetSurface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingTop: 10,
    paddingBottom: 14,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignSelf: 'center',
    marginBottom: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.hairline,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 19,
    color: COLORS.ink,
    letterSpacing: -0.3,
  },
  count: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkDim,
    fontVariant: ['tabular-nums'],
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearBtn: {
    minHeight: 42,
    paddingHorizontal: 15,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: {
    fontFamily: FONTS.heading,
    fontSize: 12.5,
    color: COLORS.danger,
  },
  closeBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingVertical: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
  },
  rowActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  rowTapFlex: {
    flex: 1,
    minWidth: 0,
  },
  rowTap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    minHeight: 58,
    gap: 10,
  },
  indexText: {
    width: 22,
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkDim,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  itemTitle: {
    fontFamily: FONTS.heading,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  itemTitleActive: {
    color: COLORS.liveCoral,
  },
  itemSub: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.inkMuted,
    marginTop: 1,
  },
  moveCol: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
  },
  moveBtn: {
    width: 34,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    width: 42,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.hairline,
    marginLeft: 90,
    marginRight: SPACING.lg,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptyText: {
    fontFamily: FONTS.body,
    fontSize: 14,
    color: COLORS.inkDim,
  },
});
