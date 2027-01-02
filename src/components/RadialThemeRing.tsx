/*
 * From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/pretty-dolphin-68
 * MIT License, Copyright (c) dexter-st
 *
 * Adapted to pure React Native Views & Animated (no SVG/CSS masks or conic-gradients)
 * as an in-player live 5-theme radial ring orb for NowPlayingModal.
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { PlayerThemeId } from '../types/audio';
import { COLORS, FONTS, PLAYER_THEMES, RADIUS } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';

interface RadialThemeRingProps {
  visible: boolean;
  activeTheme: PlayerThemeId;
  daylightMood: boolean;
  reduceMotion?: boolean;
  onSelectTheme: (theme: PlayerThemeId) => void;
  onToggleDaylightMood?: (next: boolean) => void;
  onClose: () => void;
}

const OPTION_COUNT = PLAYER_THEMES.length; // 5
const ANGLE_STEP = (Math.PI * 2) / OPTION_COUNT;
const START_ANGLE = -Math.PI / 2; // 12 o'clock

const BUTTON_SIZE = 54;
const RING_DIST = 14;
const RING_THICKNESS = 52;
const OUTER_RADIUS = BUTTON_SIZE / 2 + RING_DIST + RING_THICKNESS; // 93
const RING_DIAMETER = OUTER_RADIUS * 2; // 186
const OPTION_RADIUS = BUTTON_SIZE / 2 + RING_DIST + RING_THICKNESS / 2; // 67
const OPTION_SIZE = 42;
const BEACON_SIZE = 44;

const THEME_ICONS: Record<PlayerThemeId, keyof typeof Ionicons.glyphMap> = {
  charcoal: 'contrast-outline',
  aurora: 'sparkles-outline',
  sunset: 'sunny-outline',
  starfield: 'planet-outline',
  synth: 'grid-outline',
  matrix: 'terminal-outline',
};

function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  let diff = ((toDeg - fromDeg + 540) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

export const RadialThemeRing = React.memo(function RadialThemeRing({
  visible,
  activeTheme,
  daylightMood,
  reduceMotion = false,
  onSelectTheme,
  onToggleDaylightMood,
  onClose,
}: RadialThemeRingProps) {
  const activeIdx = Math.max(
    0,
    PLAYER_THEMES.findIndex((t) => t.id === activeTheme)
  );
  const currentCfg = PLAYER_THEMES[activeIdx];
  const stepDeg = 360 / OPTION_COUNT;

  const ringProgress = useRef(new Animated.Value(0)).current;
  const optProgress = useRef(
    PLAYER_THEMES.map(() => new Animated.Value(0))
  ).current;
  const beaconAngle = useRef(new Animated.Value(activeIdx * stepDeg)).current;
  const beaconDegRef = useRef(activeIdx * stepDeg);
  const closeSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) {
      ringProgress.setValue(0);
      closeSpin.setValue(0);
      optProgress.forEach((v) => v.setValue(0));
      return;
    }

    const targetDeg = activeIdx * (360 / OPTION_COUNT);
    beaconDegRef.current = targetDeg;
    beaconAngle.setValue(targetDeg);

    if (reduceMotion) {
      ringProgress.setValue(1);
      closeSpin.setValue(1);
      optProgress.forEach((v) => v.setValue(1));
      return;
    }

    ringProgress.setValue(0);
    closeSpin.setValue(0);
    optProgress.forEach((v) => v.setValue(0));

    Animated.parallel([
      Animated.spring(ringProgress, {
        toValue: 1,
        tension: 120,
        friction: 11,
        useNativeDriver: true,
      }),
      Animated.timing(closeSpin, {
        toValue: 1,
        duration: 320,
        easing: Easing.bezier(0.22, 1, 0.36, 1),
        useNativeDriver: true,
      }),
      Animated.stagger(
        28,
        optProgress.map((val) =>
          Animated.spring(val, {
            toValue: 1,
            tension: 140,
            friction: 12,
            useNativeDriver: true,
          })
        )
      ),
    ]).start();
  }, [activeIdx, beaconAngle, closeSpin, optProgress, reduceMotion, ringProgress, visible]);

  // Orbit active beacon cleanly along shortest circular path when theme changes while open
  useEffect(() => {
    if (!visible) return;
    const rawTarget = activeIdx * (360 / OPTION_COUNT);
    const delta = shortestAngleDelta(beaconDegRef.current, rawTarget);
    const nextDeg = beaconDegRef.current + delta;
    beaconDegRef.current = nextDeg;

    if (reduceMotion) {
      beaconAngle.setValue(nextDeg);
      return;
    }
    Animated.spring(beaconAngle, {
      toValue: nextDeg,
      tension: 135,
      friction: 12,
      useNativeDriver: true,
    }).start();
  }, [activeIdx, beaconAngle, reduceMotion, visible]);

  if (!visible) return null;

  const ringScale = ringProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.32, 1],
  });
  const ringOpacity = ringProgress.interpolate({
    inputRange: [0, 0.45, 1],
    outputRange: [0, 0.9, 1],
  });
  const centerRotate = closeSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['-90deg', '0deg'],
  });
  const beaconRotate = beaconAngle.interpolate({
    inputRange: [-720, 720],
    outputRange: ['-720deg', '720deg'],
  });

  return (
    <View style={styles.backdrop} pointerEvents="box-none">
      {/* Tap anywhere outside to dismiss */}
      <Animated.View style={[styles.scrim, { opacity: ringOpacity }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close theme menu"
        />
      </Animated.View>

      <View style={styles.centerAnchor} pointerEvents="box-none">
        {/* Donut Ring Cluster */}
        <View style={styles.ringBox} pointerEvents="box-none">
          {/* Frosted obsidian donut ring (solid thick border = zero Android shadow artifact) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.donutRing,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          {/* Subtle outer rim highlight */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.outerRim,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />
          {/* Subtle inner rim highlight */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.innerRim,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }],
              },
            ]}
          />

          {/* Orbiting active selection glow beacon (dexter-st selector-light adaptation) */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.beaconOrbit,
              {
                opacity: ringOpacity,
                transform: [{ scale: ringScale }, { rotate: beaconRotate }],
              },
            ]}
          >
            <View
              style={[
                styles.beaconDot,
                {
                  backgroundColor: currentCfg.accent,
                  borderColor: 'rgba(255,255,255,0.65)',
                },
              ]}
            />
          </Animated.View>

          {/* 5 Staggered Theme Option Nodes */}
          {PLAYER_THEMES.map((theme, idx) => {
            const angle = START_ANGLE + idx * ANGLE_STEP;
            const targetX = Math.cos(angle) * OPTION_RADIUS;
            const targetY = Math.sin(angle) * OPTION_RADIUS;
            const p = optProgress[idx];
            const tx = p.interpolate({
              inputRange: [0, 1],
              outputRange: [0, targetX],
            });
            const ty = p.interpolate({
              inputRange: [0, 1],
              outputRange: [0, targetY],
            });
            const sc = p.interpolate({
              inputRange: [0, 1],
              outputRange: [0.4, 1],
            });
            const isActive = idx === activeIdx;
            const iconColor = isActive
              ? theme.id === 'charcoal'
                ? '#0D0E13'
                : '#0A0B0F'
              : theme.accent;

            return (
              <Animated.View
                key={theme.id}
                style={[
                  styles.optionSlot,
                  {
                    opacity: p,
                    transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
                  },
                ]}
              >
                <Pressable
                  onPress={() => {
                    triggerSelectionHaptic();
                    onSelectTheme(theme.id);
                  }}
                  style={({ pressed }) => [
                    styles.optionBtn,
                    isActive
                      ? { backgroundColor: 'transparent' }
                      : {
                          backgroundColor: 'rgba(255, 255, 255, 0.06)',
                          borderWidth: StyleSheet.hairlineWidth,
                          borderColor: `${theme.accent}66`,
                        },
                    pressed ? { transform: [{ scale: 0.9 }] } : null,
                  ]}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: isActive }}
                  accessibilityLabel={`${theme.label} theme`}
                >
                  <Ionicons
                    name={THEME_ICONS[theme.id]}
                    size={isActive ? 20 : 18}
                    color={iconColor}
                  />
                </Pressable>
              </Animated.View>
            );
          })}

          {/* Center close orb with dexter-st radial sheen */}
          <Animated.View
            style={[
              styles.centerOrbWrap,
              {
                transform: [{ scale: ringScale }, { rotate: centerRotate }],
              },
            ]}
          >
            <Pressable
              onPress={() => {
                triggerSelectionHaptic();
                onClose();
              }}
              style={({ pressed }) => [
                styles.centerOrb,
                { borderColor: `${currentCfg.accent}AA` },
                pressed ? { transform: [{ scale: 0.92 }] } : null,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Close theme ring menu"
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.02)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="close" size={24} color={COLORS.ink} />
            </Pressable>
          </Animated.View>
        </View>

        {/* Active Theme Label + Day/Night Sky Mood Quick Pill */}
        <Animated.View
          style={[
            styles.captionRow,
            {
              opacity: ringOpacity,
              transform: [
                {
                  translateY: ringProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.themePill}>
            <View
              style={[styles.themeDot, { backgroundColor: currentCfg.accent }]}
            />
            <Text style={styles.themeLabel}>{currentCfg.label}</Text>
          </View>

          {onToggleDaylightMood ? (
            <Pressable
              onPress={() => {
                triggerSelectionHaptic();
                onToggleDaylightMood(!daylightMood);
              }}
              style={({ pressed }) => [
                styles.moodBtn,
                daylightMood
                  ? {
                      borderColor: `${currentCfg.accent}88`,
                      backgroundColor: 'rgba(255,255,255,0.12)',
                    }
                  : null,
                pressed ? { opacity: 0.78 } : null,
              ]}
              accessibilityRole="switch"
              accessibilityState={{ checked: daylightMood }}
              accessibilityLabel="Toggle Day or Night Sky Mood"
            >
              <Ionicons
                name={daylightMood ? 'sunny' : 'moon'}
                size={14}
                color={daylightMood ? currentCfg.accent : COLORS.inkMuted}
              />
              <Text style={styles.moodText}>{daylightMood ? 'Day' : 'Night'}</Text>
            </Pressable>
          ) : null}
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(5, 6, 10, 0.62)',
  },
  centerAnchor: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -64,
  },
  ringBox: {
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutRing: {
    position: 'absolute',
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    borderRadius: OUTER_RADIUS,
    borderWidth: RING_THICKNESS,
    borderColor: 'rgba(22, 25, 34, 0.94)',
    backgroundColor: 'transparent',
  },
  outerRim: {
    position: 'absolute',
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    borderRadius: OUTER_RADIUS,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  innerRim: {
    position: 'absolute',
    width: BUTTON_SIZE + RING_DIST * 2,
    height: BUTTON_SIZE + RING_DIST * 2,
    borderRadius: (BUTTON_SIZE + RING_DIST * 2) / 2,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  beaconOrbit: {
    position: 'absolute',
    width: RING_DIAMETER,
    height: RING_DIAMETER,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  beaconDot: {
    width: BEACON_SIZE,
    height: BEACON_SIZE,
    borderRadius: BEACON_SIZE / 2,
    marginTop: (RING_THICKNESS - BEACON_SIZE) / 2,
    borderWidth: 1.5,
  },
  optionSlot: {
    position: 'absolute',
    width: OPTION_SIZE,
    height: OPTION_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBtn: {
    width: OPTION_SIZE,
    height: OPTION_SIZE,
    borderRadius: OPTION_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOrbWrap: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
  },
  centerOrb: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: '#191D28',
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  captionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 18,
  },
  themePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 25, 34, 0.94)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  themeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  themeLabel: {
    fontFamily: FONTS.heading,
    fontSize: 13.5,
    color: COLORS.ink,
    letterSpacing: -0.1,
  },
  moodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 25, 34, 0.94)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  moodText: {
    fontFamily: FONTS.body,
    fontSize: 12.5,
    color: COLORS.ink,
  },
});
