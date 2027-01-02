/*
 * From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/red-crab-98
 * MIT License, Copyright (c) dexter-st
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { triggerSelectionHaptic } from '../utils/haptics';
import { LinearGradient } from 'expo-linear-gradient';

interface AmpPlayButtonProps {
  isPlaying: boolean;
  idleLabel?: string;
  playingLabel?: string;
  onPress?: () => void;
  reduceMotion?: boolean;
  accessibilityLabel?: string;
}

const WEAVE_H = [4, 8, 12, 16, 20, 24, 28];
const WEAVE_V = [8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96];

/**
 * Native React Native adaptation of Uiverse red-crab-98 (Amplifier play button):
 * vintage dark tolex casing with brass-piped woven grille faceplate, warm amber
 * top glow, cross-fading Play/Playing italic serif label, and pulsing red pilot
 * LED dot while playing. SVG feTurbulence/color-dodge filters are approximated
 * cleanly with layered hairline weaves & gradients (zero new deps).
 */
export function AmpPlayButton({
  isPlaying,
  idleLabel = 'Play',
  playingLabel = 'Playing',
  onPress,
  reduceMotion = false,
  accessibilityLabel,
}: AmpPlayButtonProps) {
  const activeAnim = useRef(new Animated.Value(isPlaying ? 1 : 0)).current;
  const pressAnim = useRef(new Animated.Value(0)).current;
  const ledPulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      activeAnim.setValue(isPlaying ? 1 : 0);
      return;
    }
    Animated.timing(activeAnim, {
      toValue: isPlaying ? 1 : 0,
      duration: 280,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [activeAnim, isPlaying, reduceMotion]);

  useEffect(() => {
    if (!isPlaying || reduceMotion) {
      ledPulse.stopAnimation();
      ledPulse.setValue(isPlaying ? 1 : 0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ledPulse, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(ledPulse, {
          toValue: 0.28,
          duration: 500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying, ledPulse, reduceMotion]);

  const handlePressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 110,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(pressAnim, {
      toValue: 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const handlePress = () => {
    if (!onPress) return;
    triggerSelectionHaptic();
    onPress();
  };

  const playOpacity = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });
  const playingOpacity = activeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const glowOpacity = Animated.add(
    activeAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.36] }),
    pressAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.34] })
  );
  const scale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.96],
  });

  const body = (
    <Animated.View style={[styles.casing, { transform: [{ scale }] }]}>
      {/* Subtle top-edge warm lamp wash (approximating #fa5 blur light) */}
      <Animated.View pointerEvents="none" style={[styles.lampGlow, { opacity: glowOpacity }]}>
        <LinearGradient
          colors={['rgba(255, 178, 92, 0.72)', 'rgba(255, 170, 85, 0.18)', 'rgba(255, 170, 85, 0)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Pulsing red pilot LED dot at top-right */}
      <View pointerEvents="none" style={styles.ledSocket}>
        <Animated.View
          style={[
            styles.ledCore,
            {
              opacity: isPlaying ? ledPulse : 0.18,
              backgroundColor: isPlaying ? 'rgb(255, 42, 9)' : '#FFFFFF',
            },
          ]}
        />
        {isPlaying ? (
          <Animated.View
            style={[
              styles.ledHalo,
              { opacity: ledPulse },
            ]}
          />
        ) : null}
      </View>

      {/* Brass-piped woven grille faceplate */}
      <View style={styles.faceplate}>
        {/* Woven linen speaker grille micro-lines */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {WEAVE_H.map((top) => (
            <View key={`h${top}`} style={[styles.weaveH, { top }]} />
          ))}
          {WEAVE_V.map((left) => (
            <View key={`v${left}`} style={[styles.weaveV, { left }]} />
          ))}
        </View>

        {/* Inner recessed faceplate vignette */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(0,0,0,0.34)', 'rgba(0,0,0,0.06)', 'rgba(0,0,0,0.38)']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Cross-fading Play / Playing italic serif labels */}
        <Animated.Text style={[styles.label, { opacity: playOpacity }]}>
          {idleLabel}
        </Animated.Text>
        <Animated.Text style={[styles.label, { opacity: playingOpacity }]}>
          {playingLabel}
        </Animated.Text>
      </View>
    </Animated.View>
  );

  if (!onPress) {
    return body;
  }

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (isPlaying ? playingLabel : idleLabel)}
      style={styles.pressWrap}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressWrap: {
    alignSelf: 'flex-start',
  },
  casing: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingTop: 11,
    paddingBottom: 9,
    borderRadius: 11,
    backgroundColor: '#181A1A',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1.5,
    borderTopColor: 'rgba(255, 238, 195, 0.24)',
    borderLeftColor: 'rgba(255, 238, 195, 0.14)',
    borderRightColor: 'rgba(0, 0, 0, 0.60)',
    borderBottomColor: 'rgba(0, 0, 0, 0.80)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.48,
    shadowRadius: 10,
    elevation: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  lampGlow: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 30,
    borderRadius: 12,
  },
  ledSocket: {
    position: 'absolute',
    top: 4,
    right: 10,
    width: 7,
    height: 4.5,
    borderRadius: 1.5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.38)',
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  ledCore: {
    width: '100%',
    height: '100%',
    borderRadius: 1,
  },
  ledHalo: {
    position: 'absolute',
    width: 16,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 42, 9, 0.38)',
    zIndex: -1,
  },
  faceplate: {
    width: 108,
    height: 32,
    borderRadius: 4,
    backgroundColor: '#37363E',
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderTopColor: '#D6B863',
    borderLeftColor: '#C9AA52',
    borderRightColor: '#8B7432',
    borderBottomColor: '#766027',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#FFBB00',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 3,
  },
  weaveH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.055)',
  },
  weaveV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
  },
  label: {
    position: 'absolute',
    color: '#FFFFFF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 15,
    fontWeight: '700',
    fontStyle: 'italic',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
    zIndex: 2,
  },
});
