import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PlayerThemeId } from '../types/audio';
import { getThemeConfig } from '../theme/tokens';

interface PlayerBackdropProps {
  themeId: PlayerThemeId;
  daylightMood: boolean;
  reduceMotion?: boolean;
}

const { width: W, height: H } = Dimensions.get('window');

const STAR_SEEDS = [
  { x: 0.12, y: 0.08, s: 2, d: 2100 },
  { x: 0.28, y: 0.16, s: 1.5, d: 2800 },
  { x: 0.48, y: 0.06, s: 2.5, d: 1900 },
  { x: 0.72, y: 0.13, s: 2, d: 2500 },
  { x: 0.88, y: 0.09, s: 1.5, d: 3100 },
  { x: 0.18, y: 0.34, s: 1.5, d: 2700 },
  { x: 0.82, y: 0.31, s: 2.2, d: 2200 },
  { x: 0.38, y: 0.46, s: 1.5, d: 2900 },
  { x: 0.64, y: 0.54, s: 2, d: 2400 },
  { x: 0.14, y: 0.68, s: 2.2, d: 2600 },
  { x: 0.9, y: 0.72, s: 1.6, d: 2050 },
  { x: 0.52, y: 0.84, s: 2, d: 2750 },
];

/**
 * Lightweight composite-only animated ambient backdrop inspired by
 * DevSnap gradient/particle visualizers. Honors reduced-motion accessibility.
 */
export function PlayerBackdrop({
  themeId,
  daylightMood,
  reduceMotion = false,
}: PlayerBackdropProps) {
  const theme = getThemeConfig(themeId);
  const bg = daylightMood ? theme.dayBg : theme.nightBg;
  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (reduceMotion || themeId === 'charcoal') {
      driftA.setValue(0.35);
      driftB.setValue(0.65);
      twinkle.setValue(0.6);
      return;
    }
    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(driftA, {
          toValue: 1,
          duration: 8500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftA, {
          toValue: 0,
          duration: 8500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(driftB, {
          toValue: 1,
          duration: 11000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(driftB, {
          toValue: 0,
          duration: 11000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const loopTwinkle = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkle, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkle, {
          toValue: 0.28,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loopA.start();
    loopB.start();
    loopTwinkle.start();
    return () => {
      loopA.stop();
      loopB.stop();
      loopTwinkle.stop();
    };
  }, [driftA, driftB, reduceMotion, themeId, twinkle]);

  const breatheA = driftA.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] });
  const breatheB = driftB.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] });
  const shiftA = driftA.interpolate({ inputRange: [0, 1], outputRange: [-14, 18] });
  const shiftB = driftB.interpolate({ inputRange: [0, 1], outputRange: [16, -14] });

  const gridLines = useMemo(() => [0, 1, 2, 3, 4, 5, 6], []);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={daylightMood ? [bg, '#172A40', '#0F1C2C'] : [bg, '#0B0B0F', '#070709']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Smooth feathered gradient washes (zero sharp circle edges in RN) */}
      {themeId !== 'charcoal' ? (
        <>
          <Animated.View
            style={[
              styles.washTop,
              {
                opacity: breatheA,
                transform: [{ translateY: shiftA }],
              },
            ]}
          >
            <LinearGradient
              colors={[theme.glowA, 'rgba(0, 0, 0, 0)']}
              start={{ x: 0.92, y: 0.02 }}
              end={{ x: 0.12, y: 0.78 }}
              locations={[0, 0.85]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.washBottom,
              {
                opacity: breatheB,
                transform: [{ translateY: shiftB }],
              },
            ]}
          >
            <LinearGradient
              colors={[theme.glowB, 'rgba(0, 0, 0, 0)']}
              start={{ x: 0.08, y: 0.98 }}
              end={{ x: 0.88, y: 0.22 }}
              locations={[0, 0.85]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </>
      ) : null}

      {/* Starfield twinkling specks */}
      {themeId === 'starfield' ? (
        <View style={StyleSheet.absoluteFill}>
          {STAR_SEEDS.map((star, idx) => (
            <Animated.View
              key={idx}
              style={[
                styles.star,
                {
                  left: star.x * W,
                  top: star.y * H,
                  width: star.s,
                  height: star.s,
                  borderRadius: star.s,
                  opacity: idx % 2 === 0 ? twinkle : 0.55,
                  backgroundColor: idx % 4 === 0 ? '#FFE2B3' : '#FFFFFF',
                },
              ]}
            />
          ))}
        </View>
      ) : null}

      {/* Synth Grid subtle horizon lines */}
      {themeId === 'synth' ? (
        <View style={styles.synthWrap}>
          {gridLines.map((row) => (
            <View
              key={row}
              style={[
                styles.synthLine,
                {
                  top: row * (12 + row * 5),
                  opacity: 0.08 + row * 0.03,
                  backgroundColor: row % 2 === 0 ? '#E274FF' : '#402FB5',
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  washTop: {
    position: 'absolute',
    top: -40,
    left: 0,
    right: 0,
    height: Math.max(360, H * 0.56),
  },
  washBottom: {
    position: 'absolute',
    bottom: -40,
    left: 0,
    right: 0,
    height: Math.max(340, H * 0.52),
  },
  star: {
    position: 'absolute',
  },
  synthWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 190,
    overflow: 'hidden',
  },
  synthLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
  },
});
