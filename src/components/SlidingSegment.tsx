/*
 * From Uiverse.io by chase2k25 - https://uiverse.io/chase2k25/slimy-chipmunk-97
 * MIT License, Copyright (c) chase2k25 (chandu.exe)
 */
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

export type GlassMetalTone = 'silver' | 'gold' | 'platinum';

export interface SlidingSegmentOption<T extends string> {
  id: T;
  label: string;
  accessibilityLabel?: string;
  metal?: GlassMetalTone;
}

interface MetalPalette {
  colors: readonly [string, string];
  border: string;
  glow: string;
  rim: string;
  activeText: string;
}

const METAL_PALETTES: Record<GlassMetalTone, MetalPalette> = {
  silver: {
    colors: ['rgba(192, 192, 192, 0.40)', 'rgba(224, 224, 224, 0.90)'],
    border: 'rgba(255, 255, 255, 0.56)',
    glow: 'rgba(192, 192, 192, 0.55)',
    rim: 'rgba(255, 255, 255, 0.68)',
    activeText: '#0B0B0D',
  },
  gold: {
    colors: ['rgba(255, 215, 0, 0.42)', 'rgba(255, 204, 0, 0.90)'],
    border: 'rgba(255, 235, 150, 0.65)',
    glow: 'rgba(255, 215, 0, 0.55)',
    rim: 'rgba(255, 245, 190, 0.72)',
    activeText: '#0B0B0D',
  },
  platinum: {
    colors: ['rgba(208, 231, 255, 0.42)', 'rgba(160, 216, 255, 0.90)'],
    border: 'rgba(200, 240, 255, 0.65)',
    glow: 'rgba(160, 216, 255, 0.55)',
    rim: 'rgba(224, 246, 255, 0.74)',
    activeText: '#0B0B0D',
  },
};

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
 * Native React Native adaptation of Uiverse slimy-chipmunk-97:
 * frosted bevel track with a bouncy overshooting glider pill (spring matching
 * cubic-bezier(0.37, 1.95, 0.66, 0.56)) and cross-fading Silver / Gold / Platinum
 * metallic glass finishes (zero backdrop-filter blur lag on Android).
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
  const activeOption = options[activeIndex];
  const translateX = useRef(new Animated.Value(0)).current;
  const hasMeasuredRef = useRef(false);
  const fadeMapRef = useRef<Map<string, Animated.Value>>(new Map());

  const getFade = (id: string, isInitialActive: boolean) => {
    let anim = fadeMapRef.current.get(id);
    if (!anim) {
      anim = new Animated.Value(isInitialActive ? 1 : 0);
      fadeMapRef.current.set(id, anim);
    }
    return anim;
  };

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
      tension: 190,
      friction: 14,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, slotW, reduceMotion, translateX]);

  useEffect(() => {
    const animations = options.map((opt) => {
      const anim = getFade(opt.id, opt.id === value);
      const target = opt.id === value ? 1 : 0;
      if (reduceMotion) {
        anim.setValue(target);
        return null;
      }
      return Animated.timing(anim, {
        toValue: target,
        duration: 360,
        useNativeDriver: true,
      });
    });
    const activeAnims = animations.filter((a): a is Animated.CompositeAnimation => a !== null);
    if (activeAnims.length > 0) {
      Animated.parallel(activeAnims).start();
    }
  }, [options, value, reduceMotion]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - trackWidth) > 0.5) {
      setTrackWidth(w);
    }
  };

  const isDefaultWhite = accent.toLowerCase() === COLORS.primary.toLowerCase();
  const radius = compact ? RADIUS.pill : RADIUS.lg;
  const lensRadius = compact ? RADIUS.pill : RADIUS.lg - 3;
  const activeMetal = activeOption?.metal ? METAL_PALETTES[activeOption.metal] : null;
  const lensBorderColor = activeMetal
    ? activeMetal.border
    : isDefaultWhite
      ? 'rgba(255,255,255,0.22)'
      : `${accent}66`;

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
      {/* Subtle top-left specular bevel rim echoing inset 1px 1px 4px highlight */}
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(255,255,255,0.04)', 'rgba(255,255,255,0.22)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.trackRim, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
      />
      <LinearGradient
        pointerEvents="none"
        colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.30)']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={[styles.trackBottomShadow, { borderBottomLeftRadius: radius, borderBottomRightRadius: radius }]}
      />

      {slotW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.lens,
            {
              width: slotW,
              borderRadius: lensRadius,
              borderColor: lensBorderColor,
              shadowColor: activeMetal ? activeMetal.glow : accent,
              transform: [{ translateX }],
            },
          ]}
        >
          {options.some((o) => Boolean(o.metal)) ? (
            options.map((opt) => {
              const pal = opt.metal ? METAL_PALETTES[opt.metal] : null;
              const fade = getFade(opt.id, opt.id === value);
              return (
                <Animated.View
                  key={`glaze:${opt.id}`}
                  style={[StyleSheet.absoluteFill, { opacity: fade }]}
                >
                  <LinearGradient
                    colors={
                      pal
                        ? pal.colors
                        : isDefaultWhite
                          ? ['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.06)']
                          : [`${accent}30`, `${accent}14`]
                    }
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: lensRadius }]}
                  />
                  <LinearGradient
                    colors={['rgba(255,255,255,0)', pal ? pal.rim : 'rgba(255,255,255,0.42)', 'rgba(255,255,255,0)']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.lensTopRim}
                  />
                </Animated.View>
              );
            })
          ) : (
            <>
              <LinearGradient
                colors={
                  isDefaultWhite
                    ? ['rgba(255,255,255,0.18)', 'rgba(255,255,255,0.06)']
                    : [`${accent}36`, `${accent}14`]
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[StyleSheet.absoluteFill, { borderRadius: lensRadius }]}
              />
              <LinearGradient
                colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.44)', 'rgba(255,255,255,0)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.lensTopRim}
              />
            </>
          )}
        </Animated.View>
      ) : null}

      {options.map((opt) => {
        const active = opt.id === value;
        const optMetal = opt.metal ? METAL_PALETTES[opt.metal] : null;
        const activeColor = optMetal ? optMetal.activeText : accent;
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
                active ? { fontFamily: FONTS.heading, color: activeColor } : null,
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
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.20)',
    borderLeftColor: 'rgba(255, 255, 255, 0.14)',
    borderBottomColor: 'rgba(0, 0, 0, 0.36)',
    borderRightColor: 'rgba(0, 0, 0, 0.26)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  trackCompact: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    minWidth: 256,
  },
  trackRim: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1,
    zIndex: 2,
  },
  trackBottomShadow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
    zIndex: 0,
  },
  lens: {
    position: 'absolute',
    top: PAD,
    bottom: PAD,
    left: PAD,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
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
    zIndex: 2,
    backgroundColor: 'transparent',
  },
  btn: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: 'transparent',
  },
  btnCompact: {
    minHeight: 36,
    paddingHorizontal: 14,
  },
  label: {
    fontFamily: FONTS.body,
    fontSize: 13.5,
    letterSpacing: 0.3,
    color: 'rgba(229, 229, 229, 0.80)',
    fontVariant: ['tabular-nums'],
  },
  labelCompact: {
    fontSize: 12.5,
    letterSpacing: 0.25,
  },
});
