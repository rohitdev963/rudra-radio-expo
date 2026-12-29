import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS, RADIUS } from '../theme/tokens';
import { GlassPressable } from './GlassPressable';

export interface SlidingSegmentOption<T extends string> {
  id: T;
  label: string;
  accessibilityLabel?: string;
}

interface SlidingSegmentProps<T extends string> {
  options: readonly SlidingSegmentOption<T>[];
  value: T;
  onChange: (id: T) => void;
  accent?: string;
  reduceMotion?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const PAD = 3;

/**
 * Native zero-dep travelling pill lens inspired by liquid-glass GlassTabs:
 * damped spring lens with a restrained top specular rim, zero backdrop blur lag.
 */
export function SlidingSegment<T extends string>({
  options,
  value,
  onChange,
  accent = COLORS.primary,
  reduceMotion = false,
  compact = false,
  style,
}: SlidingSegmentProps<T>) {
  const [trackWidth, setTrackWidth] = useState(0);
  const activeIndex = Math.max(0, options.findIndex((o) => o.id === value));
  const translateX = useRef(new Animated.Value(0)).current;
  const hasMeasuredRef = useRef(false);

  const slotW = trackWidth > 0 ? (trackWidth - PAD * 2) / Math.max(1, options.length) : 0;

  useEffect(() => {
    if (slotW <= 0) return;
    const target = activeIndex * slotW;
    if (!hasMeasuredRef.current || reduceMotion) {
      hasMeasuredRef.current = true;
      translateX.setValue(target);
      return;
    }
    Animated.spring(translateX, {
      toValue: target,
      tension: 280,
      friction: 28,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, slotW, reduceMotion, translateX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - trackWidth) > 0.5) {
      setTrackWidth(w);
    }
  };

  const isDefaultWhite = accent.toLowerCase() === COLORS.primary.toLowerCase();
  const radius = compact ? RADIUS.pill : RADIUS.md;
  const lensRadius = compact ? RADIUS.pill : RADIUS.sm;

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.track,
        { borderRadius: radius },
        compact ? styles.trackCompact : null,
        style,
      ]}
    >
      {/* Subtle top specular rim along the outer glass well */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.trackRim, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
      />

      {slotW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.lens,
            {
              width: slotW,
              borderRadius: lensRadius,
              borderColor: isDefaultWhite ? 'rgba(255,255,255,0.22)' : `${accent}66`,
              transform: [{ translateX }],
            },
          ]}
        >
          <LinearGradient
            colors={
              isDefaultWhite
                ? ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.06)']
                : [`${accent}30`, `${accent}14`]
            }
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: lensRadius }]}
          />
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.lensTopRim}
          />
        </Animated.View>
      ) : null}

      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <GlassPressable
            key={opt.id}
            haptic
            hitSlop={4}
            scaleTo={0.96}
            onPress={() => onChange(opt.id)}
            containerStyle={styles.slot}
            style={[styles.btn, compact ? styles.btnCompact : null]}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.accessibilityLabel ?? opt.label}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                compact ? styles.labelCompact : null,
                active ? { fontFamily: FONTS.heading, color: accent } : null,
              ]}
            >
              {opt.label}
            </Text>
          </GlassPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    position: 'relative',
    flexDirection: 'row',
    padding: PAD,
    backgroundColor: 'rgba(24, 24, 29, 0.88)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    overflow: 'hidden',
  },
  trackCompact: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderColor: 'rgba(255, 255, 255, 0.12)',
    minWidth: 256,
  },
  trackRim: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: StyleSheet.hairlineWidth,
    zIndex: 2,
  },
  lens: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  lensTopRim: {
    position: 'absolute',
    top: 0,
    left: 8,
    right: 8,
    height: 1,
  },
  slot: {
    flex: 1,
    zIndex: 1,
  },
  btn: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  btnCompact: {
    minHeight: 34,
    paddingHorizontal: 14,
  },
  label: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  labelCompact: {
    fontSize: 12.5,
  },
});
