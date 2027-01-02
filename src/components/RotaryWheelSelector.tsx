/*
 * From Uiverse.io by byllzz - https://uiverse.io/byllzz/little-wombat-0
 * MIT License, Copyright (c) byllzz (Bilal Malik)
 */
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { triggerSelectionHaptic } from '../utils/haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, FONTS } from '../theme/tokens';

export interface RotaryWheelOption<T extends string | number> {
  id: T;
  num: string;
  label: string;
}

interface RotaryWheelSelectorProps<T extends string | number> {
  options: readonly RotaryWheelOption<T>[];
  value: T;
  onChange: (id: T) => void;
  accent?: string;
  hintText?: string;
  reduceMotion?: boolean;
  accessibilityLabel?: string;
}

const PANEL_H = 164;
const ARM_W = 500;
const ARM_H = 56;
const ANGLE_STEP = 13;
const SPOKES = Array.from({ length: 9 }, (_, i) => i * 20);

/**
 * Native React Native adaptation of Uiverse little-wombat-0:
 * recessed #111 rotary dial window with knurled radial wheel disc, glowing
 * indicator dot, diagonal glass sheen, pulsing hint, and orbital numbered
 * labels spinning with cubic-bezier(0.19, 1, 0.22, 1) ease-out (zero deps,
 * 60/120fps native driver).
 */
export function RotaryWheelSelector<T extends string | number>({
  options,
  value,
  onChange,
  accent = COLORS.liveCoral,
  hintText = 'TAP TO SPIN',
  reduceMotion = false,
  accessibilityLabel = 'Rotary selector, tap to cycle option',
}: RotaryWheelSelectorProps<T>) {
  const activeIndex = Math.max(0, options.findIndex((o) => o.id === value));
  const indexAnim = useRef(new Animated.Value(activeIndex)).current;
  const hintAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      indexAnim.setValue(activeIndex);
      return;
    }
    Animated.timing(indexAnim, {
      toValue: activeIndex,
      duration: 620,
      easing: Easing.bezier(0.19, 1, 0.22, 1),
      useNativeDriver: true,
    }).start();
  }, [activeIndex, indexAnim, reduceMotion]);

  useEffect(() => {
    if (reduceMotion) {
      hintAnim.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(hintAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [hintAnim, reduceMotion]);

  const handleSpin = () => {
    if (options.length <= 1) return;
    triggerSelectionHaptic();
    const nextIdx = (activeIndex + 1) % options.length;
    onChange(options[nextIdx].id);
  };

  // Horizontal flick-to-spin reel (echoing glass-date-reel.tsx) — zero conflict with vertical ScrollView
  const activeIdxRef = useRef(activeIndex);
  const optionsRef = useRef(options);
  const onChangeRef = useRef(onChange);
  const flickConsumedRef = useRef(false);
  activeIdxRef.current = activeIndex;
  optionsRef.current = options;
  onChangeRef.current = onChange;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          optionsRef.current.length > 1 &&
          Math.abs(gs.dx) > 12 &&
          Math.abs(gs.dx) > Math.abs(gs.dy) * 1.35,
        onPanResponderGrant: () => {
          flickConsumedRef.current = false;
        },
        onPanResponderMove: (_, gs) => {
          if (flickConsumedRef.current) return;
          const opts = optionsRef.current;
          if (Math.abs(gs.dx) >= 34) {
            flickConsumedRef.current = true;
            const delta = gs.dx < 0 ? 1 : -1;
            const nextIdx = (activeIdxRef.current + delta + opts.length) % opts.length;
            triggerSelectionHaptic();
            onChangeRef.current(opts[nextIdx].id);
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (flickConsumedRef.current) return;
          const opts = optionsRef.current;
          if (Math.abs(gs.vx) > 0.35 && Math.abs(gs.dx) > 12) {
            const delta = gs.dx < 0 ? 1 : -1;
            const nextIdx = (activeIdxRef.current + delta + opts.length) % opts.length;
            triggerSelectionHaptic();
            onChangeRef.current(opts[nextIdx].id);
          }
        },
      }),
    []
  );

  const handlePressIn = () => {
    Animated.timing(pressScale, {
      toValue: 0.985,
      duration: 85,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      speed: 26,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
  };

  const maxIdx = Math.max(1, options.length - 1);
  const wheelRotate = useMemo(
    () =>
      indexAnim.interpolate({
        inputRange: [0, maxIdx],
        outputRange: ['0deg', `${-maxIdx * ANGLE_STEP}deg`],
      }),
    [indexAnim, maxIdx]
  );

  const hintOpacity = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0.95],
  });
  const hintY = hintAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -2],
  });

  const activeOpt = options[activeIndex];

  return (
    <Pressable
      onPress={handleSpin}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel}: ${activeOpt?.label ?? ''}`}
      accessibilityHint="Double tap or swipe left or right to spin"
      {...panResponder.panHandlers}
    >
      <Animated.View style={[styles.panel, { transform: [{ scale: pressScale }] }]}>
        {/* Pulsing hint pop */}
        <Animated.Text
          pointerEvents="none"
          style={[
            styles.hint,
            {
              opacity: hintOpacity,
              transform: [{ translateY: hintY }],
            },
          ]}
        >
          {hintText}
        </Animated.Text>

        {/* Knurled radial wheel disc rotating smoothly on the right */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.wheelDisc,
            { transform: [{ rotate: wheelRotate }] },
          ]}
        >
          {SPOKES.map((deg) => (
            <View
              key={deg}
              style={[
                styles.spoke,
                { transform: [{ rotate: `${deg}deg` }] },
              ]}
            />
          ))}
          <View style={styles.wheelInnerRim} />
        </Animated.View>

        {/* Glowing indicator dot on the left */}
        <View pointerEvents="none" style={styles.dotWrap}>
          <View style={[styles.dotHalo, { backgroundColor: `${accent}36` }]} />
          <View style={[styles.dotCore, { backgroundColor: accent, shadowColor: accent }]} />
        </View>

        {/* Orbital rotating labels pivoted on the wheel center */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {options.map((opt, idx) => {
            const relInput = options.map((_, i) => i);
            const rotateOut = relInput.map((i) => `${(idx - i) * ANGLE_STEP}deg`);
            const opacityOut = relInput.map((i) => {
              const dist = Math.abs(idx - i);
              if (dist === 0) return 1;
              if (dist === 1) return 0.28;
              if (dist === 2) return 0.06;
              return 0;
            });
            const scaleOut = relInput.map((i) => (i === idx ? 1 : 0.86));
            const shiftOut = relInput.map((i) => (i === idx ? 8 : 0));

            const rotate = indexAnim.interpolate({ inputRange: relInput, outputRange: rotateOut });
            const opacity = indexAnim.interpolate({ inputRange: relInput, outputRange: opacityOut });
            const scale = indexAnim.interpolate({ inputRange: relInput, outputRange: scaleOut });
            const translateX = indexAnim.interpolate({ inputRange: relInput, outputRange: shiftOut });

            return (
              <Animated.View
                key={String(opt.id)}
                style={[
                  styles.orbitalArm,
                  {
                    opacity,
                    transform: [{ rotate }],
                  },
                ]}
              >
                <Animated.View
                  style={[
                    styles.labelBlock,
                    { transform: [{ translateX }, { scale }] },
                  ]}
                >
                  <Text style={[styles.numText, { color: accent }]}>{opt.num}</Text>
                  <Text numberOfLines={1} style={styles.labelText}>
                    {opt.label}
                  </Text>
                </Animated.View>
              </Animated.View>
            );
          })}
        </View>

        {/* Soft top & bottom fade vignettes for deep drum recession */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(17,17,17,0.78)', 'rgba(17,17,17,0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.topFade}
        />
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(17,17,17,0)', 'rgba(17,17,17,0.78)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.bottomFade}
        />

        {/* Diagonal glass overlay sheen */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.24)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    height: PANEL_H,
    width: '100%',
    backgroundColor: '#111113',
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#2E2E35',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.48,
    shadowRadius: 22,
    elevation: 10,
  },
  hint: {
    position: 'absolute',
    top: 12,
    right: 16,
    fontFamily: FONTS.heading,
    fontSize: 9.5,
    letterSpacing: 1.8,
    color: 'rgba(255, 255, 255, 0.46)',
    zIndex: 20,
  },
  wheelDisc: {
    position: 'absolute',
    right: -145,
    top: PANEL_H / 2 - 145,
    width: 290,
    height: 290,
    borderRadius: 145,
    backgroundColor: '#1D1D22',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.65,
  },
  spoke: {
    position: 'absolute',
    width: 286,
    height: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
  },
  wheelInnerRim: {
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.09)',
    backgroundColor: '#16161A',
  },
  dotWrap: {
    position: 'absolute',
    left: 16,
    top: PANEL_H / 2 - 12,
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 25,
  },
  dotHalo: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
  },
  dotCore: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 8,
    elevation: 5,
  },
  orbitalArm: {
    position: 'absolute',
    left: 40,
    top: PANEL_H / 2 - ARM_H / 2,
    width: ARM_W,
    height: ARM_H,
    justifyContent: 'center',
  },
  labelBlock: {
    alignSelf: 'flex-start',
    paddingLeft: 2,
  },
  numText: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    letterSpacing: 1.2,
    marginBottom: -4,
  },
  labelText: {
    fontFamily: FONTS.heading,
    fontSize: 29,
    letterSpacing: -1,
    color: '#FFFFFF',
    textTransform: 'uppercase',
    textShadowColor: 'rgba(255, 255, 255, 0.16)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  topFade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 36,
    zIndex: 12,
  },
  bottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 36,
    zIndex: 12,
  },
});
