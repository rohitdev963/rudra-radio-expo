/*
 * From Uiverse.io by whoisyourdeadie - https://uiverse.io/whoisyourdeadie/foolish-rabbit-13
 * MIT License, Copyright (c) whoisyourdeadie (daria)
 *
 * Adapted to lightweight pure React Native Views & Animated (no CSS background-clip:text)
 * for the optional Matrix animated player theme.
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { FONTS } from '../theme/tokens';

interface MatrixRainProps {
  animate?: boolean;
  reduceMotion?: boolean;
  daylightMood?: boolean;
}

const COLUMNS = [
  { x: 0.04, dur: 4600, init: 0.18, chars: 'アイウエオ01カキクケコ9' },
  { x: 0.12, dur: 5800, init: 0.62, chars: 'ガギグゲゴ7Zザジズゼゾ3' },
  { x: 0.21, dur: 3900, init: 0.35, chars: 'サシスセソ4Rタチツテト8' },
  { x: 0.29, dur: 5100, init: 0.80, chars: 'ナニヌネノ2Xハヒフヘホ6' },
  { x: 0.38, dur: 4300, init: 0.08, chars: 'マミムメモ5Mヤユヨラリ1' },
  { x: 0.47, dur: 6100, init: 0.50, chars: 'ワヲン0987654321' },
  { x: 0.56, dur: 4100, init: 0.26, chars: 'アカサタナハマヤラワK4' },
  { x: 0.64, dur: 5500, init: 0.72, chars: 'ABCDEF0123456' },
  { x: 0.73, dur: 4800, init: 0.42, chars: 'バビブベボ9パピプペポ0' },
  { x: 0.81, dur: 3700, init: 0.14, chars: 'ダヂヅデド3Qヴァィゥェ7' },
  { x: 0.89, dur: 5400, init: 0.58, chars: 'ルレロヤユヨ8Tイキシチ2' },
  { x: 0.96, dur: 4500, init: 0.88, chars: 'ンヲロヨモホノトソコ5' },
] as const;

const COL_HEIGHT = 210;

function glyphStyleForIndex(idx: number, total: number) {
  const fromHead = total - 1 - idx;
  if (fromHead === 0) return { color: '#EEFFF4', opacity: 0.82 };
  if (fromHead === 1) return { color: '#2DFF7A', opacity: 0.62 };
  if (fromHead === 2) return { color: '#00E85A', opacity: 0.50 };
  if (fromHead <= 4) return { color: '#00CC44', opacity: 0.36 };
  if (fromHead <= 7) return { color: '#00992D', opacity: 0.22 };
  if (fromHead <= 10) return { color: '#006E1F', opacity: 0.12 };
  return { color: '#004D15', opacity: 0.05 };
}

export const MatrixRain = React.memo(function MatrixRain({
  animate = true,
  reduceMotion = false,
  daylightMood = false,
}: MatrixRainProps) {
  const { width: winW, height: winH } = useWindowDimensions();
  const progress = useRef(
    COLUMNS.map((c) => new Animated.Value(c.init))
  ).current;

  useEffect(() => {
    if (!animate || reduceMotion) {
      progress.forEach((v, idx) => {
        v.stopAnimation();
        v.setValue(COLUMNS[idx].init);
      });
      return;
    }

    let cancelled = false;
    const activeLoops: Animated.CompositeAnimation[] = [];

    COLUMNS.forEach((col, idx) => {
      const val = progress[idx];
      val.setValue(col.init);

      const startLoop = () => {
        if (cancelled) return;
        val.setValue(0);
        const loop = Animated.loop(
          Animated.timing(val, {
            toValue: 1,
            duration: col.dur,
            easing: Easing.linear,
            useNativeDriver: true,
          })
        );
        activeLoops.push(loop);
        loop.start();
      };

      const remaining = Math.max(120, Math.round((1 - col.init) * col.dur));
      const initialAnim = Animated.timing(val, {
        toValue: 1,
        duration: remaining,
        easing: Easing.linear,
        useNativeDriver: true,
      });
      activeLoops.push(initialAnim);
      initialAnim.start(({ finished }) => {
        if (finished && !cancelled) startLoop();
      });
    });

    return () => {
      cancelled = true;
      activeLoops.forEach((l) => l.stop());
      progress.forEach((v) => v.stopAnimation());
    };
  }, [animate, progress, reduceMotion]);

  const startY = -COL_HEIGHT - 24;
  const endY = winH + 40;
  const streamOpacity = reduceMotion
    ? daylightMood
      ? 0.12
      : 0.18
    : daylightMood
      ? 0.22
      : 0.34;

  return (
    <View
      pointerEvents="none"
      style={[styles.wrap, { opacity: streamOpacity }]}
    >
      {COLUMNS.map((col, ci) => {
        const glyphs = Array.from(col.chars);
        const translateY = progress[ci].interpolate({
          inputRange: [0, 1],
          outputRange: [startY, endY],
        });
        const fade = progress[ci].interpolate({
          inputRange: [0, 0.08, 0.85, 1],
          outputRange: [0, 1, 0.9, 0],
        });

        return (
          <Animated.View
            key={ci}
            style={[
              styles.col,
              {
                left: Math.round(col.x * winW) - 8,
                opacity: fade,
                transform: [{ translateY }],
              },
            ]}
          >
            {glyphs.map((ch, gi) => {
              const gStyle = glyphStyleForIndex(gi, glyphs.length);
              return (
                <Text
                  key={gi}
                  style={[
                    styles.glyph,
                    { color: gStyle.color, opacity: gStyle.opacity },
                  ]}
                >
                  {ch}
                </Text>
              );
            })}
          </Animated.View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  col: {
    position: 'absolute',
    top: 0,
    width: 16,
    alignItems: 'center',
  },
  glyph: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '700',
  },
});
