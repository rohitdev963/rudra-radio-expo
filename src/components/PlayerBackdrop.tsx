import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PlayerThemeId } from '../types/audio';
import { getThemeConfig, mixPerceptualRgba } from '../theme/tokens';
import { MatrixRain } from './MatrixRain';

interface PlayerBackdropProps {
  themeId: PlayerThemeId;
  daylightMood: boolean;
  reduceMotion?: boolean;
  animate?: boolean;
}

const STAR_SEEDS = [
  { x: 0.12, y: 0.08, s: 1.5, d: 2100 },
  { x: 0.28, y: 0.14, s: 1.2, d: 2800 },
  { x: 0.48, y: 0.06, s: 1.8, d: 1900 },
  { x: 0.72, y: 0.12, s: 1.5, d: 2500 },
  { x: 0.88, y: 0.09, s: 1.2, d: 3100 },
  { x: 0.18, y: 0.28, s: 1.2, d: 2700 },
  { x: 0.82, y: 0.26, s: 1.6, d: 2200 },
  { x: 0.38, y: 0.38, s: 1.2, d: 2900 },
  { x: 0.64, y: 0.44, s: 1.5, d: 2400 },
  { x: 0.14, y: 0.56, s: 1.4, d: 2600 },
  { x: 0.9, y: 0.62, s: 1.3, d: 2050 },
  { x: 0.52, y: 0.74, s: 1.4, d: 2750 },
];

/**
 * Lightweight composite-only animated ambient backdrop inspired by
 * DevSnap gradient/particle visualizers. Honors reduced-motion accessibility.
 */
export function PlayerBackdrop({
  themeId,
  daylightMood,
  reduceMotion = false,
  animate = true,
}: PlayerBackdropProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const [appActive, setAppActive] = useState(
    AppState.currentState !== 'background' && AppState.currentState !== 'inactive'
  );
  const theme = getThemeConfig(themeId);
  const bg = daylightMood ? theme.dayBg : theme.nightBg;
  const driftA = useRef(new Animated.Value(0)).current;
  const driftB = useRef(new Animated.Value(0)).current;
  const twinkle = useRef(new Animated.Value(0.18)).current;

  useEffect(() => {
    setAppActive(
      AppState.currentState !== 'background' && AppState.currentState !== 'inactive'
    );
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!animate || !appActive || reduceMotion || themeId === 'charcoal') {
      driftA.stopAnimation();
      driftB.stopAnimation();
      twinkle.stopAnimation();
      driftA.setValue(0.35);
      driftB.setValue(0.65);
      twinkle.setValue(0.24);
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
          toValue: 0.38,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(twinkle, {
          toValue: 0.1,
          duration: 2600,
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
  }, [animate, appActive, driftA, driftB, reduceMotion, themeId, twinkle]);

  const breatheA = driftA.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] });
  const breatheB = driftB.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0.95] });
  const shiftA = driftA.interpolate({ inputRange: [0, 1], outputRange: [-14, 18] });
  const shiftB = driftB.interpolate({ inputRange: [0, 1], outputRange: [16, -14] });

  const gridLines = useMemo(() => [0, 1, 2, 3, 4, 5, 6], []);
  const washMidA = useMemo(() => mixPerceptualRgba(theme.glowA, theme.glowB, 0.35), [theme.glowA, theme.glowB]);
  const washMidB = useMemo(() => mixPerceptualRgba(theme.glowB, theme.glowA, 0.30), [theme.glowA, theme.glowB]);
  const skyMid = useMemo(() => mixPerceptualRgba(bg, daylightMood ? '#14253B' : '#09090D', 0.55), [bg, daylightMood]);
  const washHTop = Math.max(360, winH * 0.56);
  const washHBot = Math.max(340, winH * 0.52);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={daylightMood ? [bg, skyMid, '#0F1C2C'] : [bg, skyMid, '#070709']}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Smooth feathered linear-light blended ambient washes */}
      {themeId !== 'charcoal' ? (
        <>
          <Animated.View
            style={[
              styles.washTop,
              {
                height: washHTop,
                opacity: breatheA,
                transform: [{ translateY: shiftA }],
              },
            ]}
          >
            <LinearGradient
              colors={[theme.glowA, mixPerceptualRgba(washMidA, 'rgba(0,0,0,0)', 0.58), 'rgba(0, 0, 0, 0)']}
              start={{ x: 0.92, y: 0.02 }}
              end={{ x: 0.12, y: 0.78 }}
              locations={[0, 0.45, 0.88]}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
          <Animated.View
            style={[
              styles.washBottom,
              {
                height: washHBot,
                opacity: breatheB,
                transform: [{ translateY: shiftB }],
              },
            ]}
          >
            <LinearGradient
              colors={[theme.glowB, mixPerceptualRgba(washMidB, 'rgba(0,0,0,0)', 0.60), 'rgba(0, 0, 0, 0)']}
              start={{ x: 0.08, y: 0.98 }}
              end={{ x: 0.88, y: 0.22 }}
              locations={[0, 0.45, 0.88]}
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
                  left: star.x * winW,
                  top: star.y * winH,
                  width: star.s,
                  height: star.s,
                  borderRadius: star.s,
                  opacity: idx % 2 === 0 ? twinkle : 0.18,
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

      {/* Matrix Digital Rain (subtle, battery-safe native-driver theme layer) */}
      {themeId === 'matrix' ? (
        <MatrixRain
          animate={animate && appActive}
          reduceMotion={reduceMotion}
          daylightMood={daylightMood}
        />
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
  },
  washBottom: {
    position: 'absolute',
    bottom: -40,
    left: 0,
    right: 0,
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
