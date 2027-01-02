/*
 * From Uiverse.io by Mayurwaghgpr - https://uiverse.io/Mayurwaghgpr/foolish-liger-76
 * MIT License, Copyright (c) Mayurwaghgpr (mayur wagh)
 *
 * Adapted to pure React Native Views & Animated as an interactive Quick-Dial [1-5]
 * spring-pop dock with horizontal drag-to-scrub & floating station tooltip pills.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { AudioItem } from '../types/audio';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';

interface QuickDialDockProps {
  slots: (AudioItem | null)[];
  currentId?: string;
  accent?: string;
  reduceMotion?: boolean;
  onTap: (slotIdx: number) => void;
  onLongPress?: (slotIdx: number) => void;
}

const TOOLTIP_MAX_W = 168;
const LONG_PRESS_MS = 380;

export const QuickDialDock = React.memo(function QuickDialDock({
  slots,
  currentId,
  accent = COLORS.primary,
  reduceMotion = false,
  onTap,
  onLongPress,
}: QuickDialDockProps) {
  const count = slots.length;
  const [dockWidth, setDockWidth] = useState(0);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const [tooltipVisible, setTooltipVisible] = useState(false);

  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;
  const onLongPressRef = useRef(onLongPress);
  onLongPressRef.current = onLongPress;
  const dockRef = useRef<React.ComponentRef<typeof View>>(null);
  const dockWidthRef = useRef(0);
  const dockLeftRef = useRef(0);
  const measuredRef = useRef(false);
  const activeIdxRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const longPressFiredRef = useRef(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotionRef = useRef(reduceMotion);
  reduceMotionRef.current = reduceMotion;
  const mountedRef = useRef(true);

  const lifts = useRef(slots.map(() => new Animated.Value(0))).current;
  const scales = useRef(slots.map(() => new Animated.Value(1))).current;
  const dockScaleX = useRef(new Animated.Value(1)).current;
  const tooltipOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const animateToFocus = useCallback(
    (targetIdx: number | null) => {
      const rm = reduceMotionRef.current;
      const anims: Animated.CompositeAnimation[] = [];

      if (rm) {
        lifts.forEach((v) => v.setValue(0));
        scales.forEach((v, i) => v.setValue(i === targetIdx ? 1.04 : 1));
        dockScaleX.setValue(1);
        tooltipOpacity.setValue(targetIdx === null ? 0 : 1);
        return;
      }

      lifts.forEach((v, i) => {
        const dist = targetIdx === null ? 99 : Math.abs(i - targetIdx);
        const toLift = dist === 0 ? -12 : dist === 1 ? -4 : 0;
        const toScale = dist === 0 ? 1.24 : dist === 1 ? 1.06 : 1;
        anims.push(
          Animated.spring(v, {
            toValue: toLift,
            tension: 240,
            friction: 15,
            useNativeDriver: true,
          })
        );
        anims.push(
          Animated.spring(scales[i], {
            toValue: toScale,
            tension: 240,
            friction: 15,
            useNativeDriver: true,
          })
        );
      });

      anims.push(
        Animated.spring(dockScaleX, {
          toValue: targetIdx === null ? 1 : 1.025,
          tension: 220,
          friction: 18,
          useNativeDriver: true,
        })
      );

      anims.push(
        Animated.timing(tooltipOpacity, {
          toValue: targetIdx === null ? 0 : 1,
          duration: targetIdx === null ? 160 : 110,
          useNativeDriver: true,
        })
      );

      Animated.parallel(anims).start();
    },
    [dockScaleX, lifts, scales, tooltipOpacity]
  );

  const refreshDockBounds = useCallback(() => {
    dockRef.current?.measureInWindow((x, _y, w) => {
      if (Number.isFinite(x) && Number.isFinite(w) && w > 0) {
        dockLeftRef.current = x;
        dockWidthRef.current = w;
        measuredRef.current = true;
      }
    });
  }, []);

  const indexFromEvent = useCallback((pageX: number, locationX: number): number => {
    const w = dockWidthRef.current;
    const n = slotsRef.current.length;
    if (w <= 0 || n <= 0) return 0;
    const localX = measuredRef.current ? pageX - dockLeftRef.current : locationX;
    const raw = Math.floor((localX / w) * n);
    return Math.max(0, Math.min(n - 1, raw));
  }, []);

  const setFocused = useCallback(
    (idx: number | null, triggerHaptic = false) => {
      if (activeIdxRef.current === idx) return;
      activeIdxRef.current = idx;
      if (idx !== null && triggerHaptic) triggerSelectionHaptic();
      setFocusedIdx(idx);
      if (idx !== null) setTooltipVisible(true);
      animateToFocus(idx);
    },
    [animateToFocus]
  );

  const scheduleHide = useCallback(
    (delayMs: number) => {
      clearHideTimer();
      hideTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        activeIdxRef.current = null;
        setFocusedIdx(null);
        setTooltipVisible(false);
        animateToFocus(null);
      }, delayMs);
    },
    [animateToFocus, clearHideTimer]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 8 && Math.abs(gs.dx) > Math.abs(gs.dy) * 1.25,
        onPanResponderTerminationRequest: () => !draggingRef.current,
        onPanResponderGrant: (evt) => {
          clearHideTimer();
          clearLongPress();
          refreshDockBounds();
          draggingRef.current = false;
          longPressFiredRef.current = false;
          const idx = indexFromEvent(evt.nativeEvent.pageX, evt.nativeEvent.locationX);
          setFocused(idx, true);

          if (onLongPressRef.current) {
            longPressTimerRef.current = setTimeout(() => {
              if (!mountedRef.current || draggingRef.current) return;
              longPressFiredRef.current = true;
              triggerSelectionHaptic();
              onLongPressRef.current?.(idx);
            }, LONG_PRESS_MS);
          }
        },
        onPanResponderMove: (evt, gs) => {
          if (Math.abs(gs.dx) > 8) {
            draggingRef.current = true;
            clearLongPress();
          }
          const idx = indexFromEvent(evt.nativeEvent.pageX, evt.nativeEvent.locationX);
          setFocused(idx, true);
        },
        onPanResponderRelease: () => {
          clearLongPress();
          const idx = activeIdxRef.current;
          const wasLongPress = longPressFiredRef.current;
          draggingRef.current = false;
          longPressFiredRef.current = false;
          if (!wasLongPress && idx !== null) {
            onTapRef.current(idx);
          }
          // Brief linger so the user can read the popped station tooltip
          scheduleHide(wasLongPress ? 750 : 620);
        },
        onPanResponderTerminate: () => {
          clearLongPress();
          draggingRef.current = false;
          longPressFiredRef.current = false;
          scheduleHide(120);
        },
      }),
    [clearHideTimer, clearLongPress, indexFromEvent, refreshDockBounds, scheduleHide, setFocused]
  );

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const w = e.nativeEvent.layout.width;
      dockWidthRef.current = w;
      setDockWidth(w);
      refreshDockBounds();
    },
    [refreshDockBounds]
  );

  if (count === 0) return null;

  const focusedSlot = focusedIdx !== null ? slots[focusedIdx] : null;
  const tooltipText =
    focusedIdx !== null
      ? focusedSlot
        ? focusedSlot.title
        : `Slot ${focusedIdx + 1} · Hold to pin`
      : '';

  const slotW = dockWidth > 0 && count > 0 ? dockWidth / count : 0;
  const rawCenter = focusedIdx !== null ? slotW * (focusedIdx + 0.5) : 0;
  const halfTip = Math.min(TOOLTIP_MAX_W, Math.max(96, dockWidth * 0.52)) / 2;
  const clampedCenter =
    dockWidth > 0
      ? Math.max(halfTip, Math.min(dockWidth - halfTip, rawCenter))
      : 0;

  return (
    <View style={styles.root}>
      {/* Floating glass tooltip pill perched above the popped slot */}
      {tooltipVisible && focusedIdx !== null && dockWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.tooltipHost,
            {
              left: clampedCenter - halfTip,
              width: halfTip * 2,
              opacity: tooltipOpacity,
              transform: [
                {
                  translateY: tooltipOpacity.interpolate({
                    inputRange: [0, 1],
                    outputRange: [6, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View
            style={[
              styles.tooltipPill,
              {
                borderColor: focusedSlot
                  ? `${accent}88`
                  : 'rgba(255, 255, 255, 0.22)',
              },
            ]}
          >
            <View
              style={[
                styles.tooltipDot,
                {
                  backgroundColor: focusedSlot
                    ? accent
                    : 'rgba(255, 255, 255, 0.35)',
                },
              ]}
            />
            <Text numberOfLines={1} style={styles.tooltipText}>
              {tooltipText}
            </Text>
          </View>
        </Animated.View>
      ) : null}

      <Animated.View
        ref={dockRef}
        collapsable={false}
        onLayout={onLayout}
        style={[
          styles.dock,
          { transform: [{ scaleX: dockScaleX }] },
        ]}
        {...panResponder.panHandlers}
      >
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.09)', 'rgba(255,255,255,0.03)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: RADIUS.pill }]}
        />

        <View style={styles.row} pointerEvents="none">
          {slots.map((slot, idx) => {
            const active = Boolean(slot && slot.id === currentId);
            const filled = Boolean(slot);
            const popped = focusedIdx === idx;
            return (
              <React.Fragment key={`qdd:${idx}`}>
                {idx > 0 ? <View style={styles.divider} /> : null}
                <View style={styles.slotOuter}>
                  <Animated.View
                    style={[
                      styles.slotBubble,
                      active
                        ? { backgroundColor: `${accent}26` }
                        : popped
                          ? {
                              backgroundColor: 'rgba(25, 28, 38, 0.96)',
                              borderWidth: 1,
                              borderColor: `${accent}77`,
                            }
                          : null,
                      {
                        transform: [
                          { translateY: lifts[idx] ?? 0 },
                          { scale: scales[idx] ?? 1 },
                        ],
                      },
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
                        styles.num,
                        filled
                          ? { color: active || popped ? accent : COLORS.ink }
                          : { color: popped ? COLORS.inkMuted : COLORS.inkDim },
                      ]}
                    >
                      {idx + 1}
                    </Text>
                    <View
                      style={[
                        styles.dot,
                        filled
                          ? {
                              backgroundColor:
                                active || popped
                                  ? accent
                                  : 'rgba(255,255,255,0.48)',
                            }
                          : { backgroundColor: 'rgba(255,255,255,0.12)' },
                      ]}
                    />
                  </Animated.View>
                </View>
              </React.Fragment>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    zIndex: 12,
  },
  tooltipHost: {
    position: 'absolute',
    top: -48,
    alignItems: 'center',
    zIndex: 20,
  },
  tooltipPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: '100%',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: '#141720',
    borderWidth: 1,
  },
  tooltipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    flexShrink: 0,
  },
  tooltipText: {
    fontFamily: FONTS.heading,
    fontSize: 11.5,
    color: COLORS.ink,
    flexShrink: 1,
  },
  dock: {
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(20, 23, 30, 0.88)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'visible',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingHorizontal: 4,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  slotOuter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
  },
  slotBubble: {
    minWidth: 46,
    height: 36,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  num: {
    fontFamily: FONTS.mono,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
});
