/*
 * From Uiverse.io by Galahhad - https://uiverse.io/Galahhad/strong-squid-82
 * MIT License, Copyright (c) https://youtu.be/S6T6hrc8cQo, Galahhad (Galahad)
 */
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

interface DayNightSwitchProps {
  isNight: boolean;
  onToggle: (nextIsNight: boolean) => void;
  reduceMotion?: boolean;
}

const W = 66;
const H = 30;
const KNOB = 23;

/**
 * Native React Native adaptation of Uiverse strong-squid-82:
 * Day sky (#3D7EAE) with yellow sun & fluffy clouds transitioning smoothly to
 * Night sky (#1D1F2C) with twinkling stars & cratered moon.
 */
export function DayNightSwitch({
  isNight,
  onToggle,
  reduceMotion = false,
}: DayNightSwitchProps) {
  const prog = useRef(new Animated.Value(isNight ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      prog.setValue(isNight ? 1 : 0);
      return;
    }
    Animated.timing(prog, {
      toValue: isNight ? 1 : 0,
      duration: 460,
      easing: Easing.bezier(0, -0.02, 0.4, 1.25),
      useNativeDriver: false,
    }).start();
  }, [isNight, prog, reduceMotion]);

  const bgColor = prog.interpolate({
    inputRange: [0, 1],
    outputRange: ['#3D7EAE', '#1D1F2C'],
  });
  const knobX = prog.interpolate({
    inputRange: [0, 1],
    outputRange: [3.5, W - KNOB - 3.5],
  });
  const moonX = prog.interpolate({
    inputRange: [0, 1],
    outputRange: [KNOB, 0],
  });
  const cloudsY = prog.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 26],
  });
  const starsY = prog.interpolate({
    inputRange: [0, 1],
    outputRange: [-22, 0],
  });
  const starsOpacity = prog.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0, 0, 1],
  });

  return (
    <Pressable
      onPress={() => onToggle(!isNight)}
      accessibilityRole="switch"
      accessibilityState={{ checked: isNight }}
      accessibilityLabel={isNight ? 'Sky mood: Night' : 'Sky mood: Day'}
    >
      <Animated.View style={[styles.track, { backgroundColor: bgColor }]}>
        {/* Clouds */}
        <Animated.View style={[styles.clouds, { transform: [{ translateY: cloudsY }] }]}>
          <View style={[styles.cloudPuff, { width: 14, height: 14, left: 10, bottom: -4, backgroundColor: '#AACADF' }]} />
          <View style={[styles.cloudPuff, { width: 16, height: 16, left: 26, bottom: -6, backgroundColor: '#AACADF' }]} />
          <View style={[styles.cloudPuff, { width: 18, height: 18, left: 42, bottom: -3, backgroundColor: '#AACADF' }]} />
          <View style={[styles.cloudPuff, { width: 15, height: 15, left: 14, bottom: -7, backgroundColor: '#F3FDFF' }]} />
          <View style={[styles.cloudPuff, { width: 17, height: 17, left: 32, bottom: -8, backgroundColor: '#F3FDFF' }]} />
          <View style={[styles.cloudPuff, { width: 19, height: 19, left: 49, bottom: -5, backgroundColor: '#F3FDFF' }]} />
        </Animated.View>

        {/* Stars */}
        <Animated.View
          style={[
            styles.stars,
            { opacity: starsOpacity, transform: [{ translateY: starsY }] },
          ]}
        >
          <View style={[styles.star, { left: 9, top: 7, width: 3.5, height: 3.5 }]} />
          <View style={[styles.star, { left: 20, top: 14, width: 2.5, height: 2.5 }]} />
          <View style={[styles.star, { left: 13, top: 20, width: 2, height: 2 }]} />
          <View style={[styles.star, { left: 27, top: 8, width: 2.5, height: 2.5 }]} />
          <View style={[styles.star, { left: 31, top: 19, width: 3, height: 3 }]} />
        </Animated.View>

        {/* Concentric halo + Sun/Moon knob */}
        <Animated.View style={[styles.knobWrap, { transform: [{ translateX: knobX }] }]}>
          <View style={styles.haloOuter} />
          <View style={styles.haloInner} />
          <View style={styles.sun}>
            <Animated.View style={[styles.moon, { transform: [{ translateX: moonX }] }]}>
              <View style={[styles.crater, { width: 7, height: 7, left: 4, top: 9 }]} />
              <View style={[styles.crater, { width: 4, height: 4, left: 13, top: 11 }]} />
              <View style={[styles.crater, { width: 3, height: 3, left: 9, top: 4 }]} />
            </Animated.View>
          </View>
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: W,
    height: H,
    borderRadius: 999,
    overflow: 'hidden',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  clouds: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: H,
  },
  cloudPuff: {
    position: 'absolute',
    borderRadius: 99,
  },
  stars: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: W,
    height: H,
  },
  star: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: '#FFFFFF',
  },
  knobWrap: {
    position: 'absolute',
    width: KNOB,
    height: KNOB,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloOuter: {
    position: 'absolute',
    width: KNOB + 22,
    height: KNOB + 22,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  haloInner: {
    position: 'absolute',
    width: KNOB + 11,
    height: KNOB + 11,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.11)',
  },
  sun: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#ECCA2F',
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  moon: {
    width: KNOB,
    height: KNOB,
    borderRadius: KNOB / 2,
    backgroundColor: '#C4C9D1',
  },
  crater: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: '#959DB1',
  },
});
