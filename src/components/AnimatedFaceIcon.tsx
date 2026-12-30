/*
 * From Uiverse.io by preet_7613 - https://uiverse.io/preet_7613/new-cougar-63
 * MIT License, Copyright (c) preet_7613 (Preet)
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface AnimatedFaceIconProps {
  size?: number;
  color?: string;
  reduceMotion?: boolean;
}

/**
 * Native React Native adaptation of Uiverse new-cougar-63:
 * minimal geometric line-art face with intro settle, left-right scanning
 * pupils, periodic eyelid blinks, and curved frown arch — built purely with
 * native View geometry + Animated transforms (zero SVG deps, 60/120fps).
 */
export function AnimatedFaceIcon({
  size = 64,
  color = COLORS.inkDim,
  reduceMotion = false,
}: AnimatedFaceIconProps) {
  const s = size / 320;
  const sw = Math.max(2.5, 25 * s);
  const w = 320 * s;
  const h = 380 * s;

  const introEyesY = useRef(new Animated.Value(reduceMotion ? 15 * s : 112.5 * s)).current;
  const introNoseY = useRef(new Animated.Value(reduceMotion ? 22.5 * s : 0)).current;
  const mouthReveal = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  const pupilX = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      introEyesY.setValue(15 * s);
      introNoseY.setValue(22.5 * s);
      mouthReveal.setValue(1);
      pupilX.setValue(0);
      blink.setValue(0);
      return;
    }

    const intro = Animated.sequence([
      Animated.delay(180),
      Animated.parallel([
        Animated.timing(introEyesY, {
          toValue: 15 * s,
          duration: 820,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(introNoseY, {
          toValue: 22.5 * s,
          duration: 820,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.delay(360),
          Animated.timing(mouthReveal, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    const pupilLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pupilX, { toValue: -35 * s, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(500),
        Animated.timing(pupilX, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(500),
        Animated.timing(pupilX, { toValue: -35 * s, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(500),
        Animated.timing(pupilX, { toValue: 0, duration: 500, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(500),
      ])
    );

    const blinkLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1600),
        Animated.timing(blink, { toValue: 1, duration: 100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(blink, { toValue: 0, duration: 100, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.delay(2200),
      ])
    );

    let loopTimer: ReturnType<typeof setTimeout> | null = null;
    intro.start(({ finished }) => {
      if (!finished) return;
      loopTimer = setTimeout(() => {
        pupilLoop.start();
        blinkLoop.start();
      }, 150);
    });

    return () => {
      if (loopTimer) clearTimeout(loopTimer);
      intro.stop();
      pupilLoop.stop();
      blinkLoop.stop();
    };
  }, [blink, introEyesY, introNoseY, mouthReveal, pupilX, reduceMotion, s]);

  const lidDrop = blink.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 17.5 * s],
  });
  const pupilScaleY = blink.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.08],
  });
  const mouthOpacity = mouthReveal.interpolate({
    inputRange: [0, 0.15, 1],
    outputRange: [0, 1, 1],
  });
  const mouthScaleX = mouthReveal.interpolate({
    inputRange: [0, 1],
    outputRange: [0.05, 1],
  });

  // Eye geometry (original points="37,0 0,120 75,120" + pupil 55,120->155)
  const renderEye = (leftPx: number, key: string) => {
    const legLen = 125.7 * s;
    return (
      <View
        key={key}
        style={{
          position: 'absolute',
          left: leftPx,
          top: 0,
          width: 75 * s,
          height: 155 * s,
        }}
      >
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: 75 * s,
            height: 120 * s,
            transform: [{ translateY: lidDrop }],
          }}
        >
          {/* Left diagonal lid */}
          <View
            style={{
              position: 'absolute',
              width: sw,
              height: legLen,
              left: 18.5 * s - sw / 2,
              top: 60 * s - legLen / 2,
              backgroundColor: color,
              borderRadius: sw / 2,
              transform: [{ rotate: '17.13deg' }],
            }}
          />
          {/* Right diagonal lid */}
          <View
            style={{
              position: 'absolute',
              width: sw,
              height: legLen,
              left: 56 * s - sw / 2,
              top: 60 * s - legLen / 2,
              backgroundColor: color,
              borderRadius: sw / 2,
              transform: [{ rotate: '-17.57deg' }],
            }}
          />
          {/* Horizontal bottom lid */}
          <View
            style={{
              position: 'absolute',
              left: -sw / 2,
              width: 75 * s + sw,
              top: 120 * s - sw / 2,
              height: sw,
              backgroundColor: color,
              borderRadius: sw / 2,
            }}
          />
        </Animated.View>

        {/* Shifting & blinking pupil */}
        <Animated.View
          style={{
            position: 'absolute',
            left: 55 * s - sw / 2,
            top: 120 * s - sw * 0.15,
            width: sw,
            height: 35 * s + sw * 0.3,
            backgroundColor: color,
            borderRadius: sw / 2,
            transform: [
              { translateX: pupilX },
              { translateY: lidDrop },
              { scaleY: pupilScaleY },
            ],
          }}
        />
      </View>
    );
  };

  return (
    <View style={[styles.wrap, { width: w, height: h }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {/* Eyes pair */}
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: w,
          height: 155 * s,
          transform: [{ translateY: introEyesY }],
        }}
      >
        {renderEye(15 * s, 'left')}
        {renderEye(230 * s, 'right')}
      </Animated.View>

      {/* Center rounded nose rectangle */}
      <Animated.View
        style={{
          position: 'absolute',
          left: (132.5 - 12.5) * s,
          top: (112.5 - 12.5) * s,
          width: (55 + 25) * s,
          height: (155 + 25) * s,
          borderWidth: sw,
          borderColor: color,
          borderRadius: 4 * s + sw * 0.5,
          transform: [{ translateY: introNoseY }],
        }}
      />

      {/* Sad arch mouth revealing from center outward */}
      <Animated.View
        style={{
          position: 'absolute',
          left: 46 * s,
          top: 320 * s,
          width: 228 * s,
          height: 62 * s,
          opacity: mouthOpacity,
          transform: [{ scaleX: mouthScaleX }],
        }}
      >
        <View style={{ width: 228 * s, height: 48 * s, overflow: 'hidden' }}>
          <View
            style={{
              position: 'absolute',
              left: -61 * s,
              top: 0,
              width: 350 * s,
              height: 350 * s,
              borderRadius: 175 * s,
              borderWidth: sw,
              borderColor: color,
            }}
          />
        </View>
        {/* Crisp rounded end caps aligned to R_mid=162.5*s at y=48*s */}
        <View
          style={{
            position: 'absolute',
            left: 12.6 * s - sw / 2,
            top: 48 * s - sw / 2,
            width: sw,
            height: sw,
            borderRadius: sw / 2,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: 'absolute',
            right: 12.6 * s - sw / 2,
            top: 48 * s - sw / 2,
            width: sw,
            height: sw,
            borderRadius: sw / 2,
            backgroundColor: color,
          }}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
  },
});
