import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArtworkStyle } from '../types/audio';
import { COLORS, FONTS } from '../theme/tokens';
import { formatBitrate } from '../utils/format';
import { StationArtwork } from './StationArtwork';

interface ArtworkStageProps {
  styleMode: ArtworkStyle;
  uri?: string;
  seed?: string;
  title: string;
  subtitle: string;
  codec?: string;
  bitrateKbps?: number;
  isLiveRadio: boolean;
  isPlaying: boolean;
  accent: string;
  size: number;
  reduceMotion?: boolean;
}

/**
 * Switchable Now Playing artwork stage inspired by DevSnap's classic spinning
 * vinyl turntable & retro CSS cassette concepts, built purely with native
 * Animated transforms (60/120fps, zero WebView).
 */
export function ArtworkStage({
  styleMode,
  uri,
  seed,
  title,
  subtitle,
  codec,
  bitrateKbps,
  isLiveRadio,
  isPlaying,
  accent,
  size,
  reduceMotion = false,
}: ArtworkStageProps) {
  const spin = useRef(new Animated.Value(0)).current;
  const spinValueRef = useRef(0);
  const pulse = useRef(new Animated.Value(0)).current;
  const arm = useRef(new Animated.Value(isPlaying ? 1 : 0)).current;
  const sleeveSlide = useRef(new Animated.Value(isPlaying ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      arm.setValue(isPlaying ? 1 : 0);
      sleeveSlide.setValue(isPlaying ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.timing(arm, {
        toValue: isPlaying ? 1 : 0,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(sleeveSlide, {
        toValue: isPlaying ? 1 : 0,
        tension: 120,
        friction: 15,
        useNativeDriver: true,
      }),
    ]).start();
  }, [arm, isPlaying, reduceMotion, sleeveSlide]);

  useEffect(() => {
    if (!isPlaying || reduceMotion || styleMode === 'cover') {
      spin.stopAnimation((val) => {
        spinValueRef.current = Number.isFinite(val) ? ((val % 1) + 1) % 1 : 0;
      });
      return;
    }
    const period = styleMode === 'vinyl' ? 11000 : 4800;
    let activeLoop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    const startVal = spinValueRef.current;
    spin.setValue(startVal);

    const startInfinite = () => {
      if (cancelled) return;
      spin.setValue(0);
      spinValueRef.current = 0;
      activeLoop = Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: period,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      activeLoop.start();
    };

    if (startVal > 0.005 && startVal < 0.995) {
      Animated.timing(spin, {
        toValue: 1,
        duration: Math.max(80, Math.round((1 - startVal) * period)),
        easing: Easing.linear,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && !cancelled) startInfinite();
      });
    } else {
      startInfinite();
    }

    return () => {
      cancelled = true;
      if (activeLoop) activeLoop.stop();
      spin.stopAnimation((val) => {
        spinValueRef.current = Number.isFinite(val) ? ((val % 1) + 1) % 1 : 0;
      });
    };
  }, [isPlaying, reduceMotion, spin, styleMode]);

  useEffect(() => {
    if (!isPlaying || !isLiveRadio || reduceMotion) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [isLiveRadio, isPlaying, pulse, reduceMotion]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (styleMode === 'vinyl') {
    const discSize = Math.round(size * 0.68);
    const labelSize = Math.round(discSize * 0.44);
    const armRotate = arm.interpolate({
      inputRange: [0, 1],
      outputRange: ['-24deg', '14deg'],
    });
    const sleeveTx = sleeveSlide.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -Math.round(size * 0.11)],
    });
    const discTx = sleeveSlide.interpolate({
      inputRange: [0, 1],
      outputRange: [0, Math.round(size * 0.1)],
    });
    const discOffsetTop = Math.round((size - discSize) / 2);
    return (
      <View key="stage-vinyl" style={[styles.wrap, { width: size, height: size }]}>
        {/* Spinning LP disc tucked behind album sleeve, sliding gracefully out when playing */}
        <Animated.View
          key="vinyl-disc"
          style={[
            styles.vinylDisc,
            {
              position: 'absolute',
              top: discOffsetTop,
              left: Math.round(size * 0.21),
              width: discSize,
              height: discSize,
              borderRadius: discSize / 2,
              zIndex: 1,
              elevation: 6,
              transform: [{ translateX: discTx }, { rotate }],
            },
          ]}
        >
          {/* Outer machined platter bezel & concentric groove rings */}
          <View style={[styles.platterRim, { top: 3, right: 3, bottom: 3, left: 3, borderRadius: discSize / 2 }]} />
          <View style={[styles.groove, { top: 12, right: 12, bottom: 12, left: 12, borderRadius: discSize / 2 }]} />
          <View style={[styles.groove, { top: 24, right: 24, bottom: 24, left: 24, borderRadius: discSize / 2 }]} />
          <View style={[styles.groove, { top: 36, right: 36, bottom: 36, left: 36, borderRadius: discSize / 2 }]} />
          <View style={[styles.groove, { top: 48, right: 48, bottom: 48, left: 48, borderRadius: discSize / 2 }]} />
          {/* Specular turntable sheen wedge */}
          <LinearGradient
            colors={['rgba(255,255,255,0.16)', 'rgba(255,255,255,0.0)', 'rgba(255,255,255,0.11)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: discSize / 2 }]}
          />
          {/* Center artwork label */}
          <View
            style={[
              styles.vinylLabel,
              {
                width: labelSize,
                height: labelSize,
                borderRadius: labelSize / 2,
                borderColor: `${accent}88`,
              },
            ]}
          >
            <StationArtwork
              uri={uri}
              seed={seed}
              title={title}
              isLiveRadio={isLiveRadio}
              size={labelSize}
              borderRadius={labelSize / 2}
              cropBorder
            />
            <View style={styles.spindle} />
          </View>
        </Animated.View>

        {/* Square LP jacket sleeve gliding slightly left to reveal the spinning disc */}
        <Animated.View
          key="vinyl-sleeve"
          style={[
            styles.vinylSleeve,
            {
              position: 'absolute',
              top: discOffsetTop,
              left: Math.round(size * 0.12),
              width: discSize,
              height: discSize,
              zIndex: 2,
              elevation: 14,
              transform: [{ translateX: sleeveTx }],
            },
          ]}
        >
          <StationArtwork
            uri={uri}
            seed={seed}
            title={title}
            isLiveRadio={isLiveRadio}
            size={discSize}
            borderRadius={12}
            cropBorder
          />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0.12)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.28)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[StyleSheet.absoluteFill, { borderRadius: 12 }]}
          />
          <View pointerEvents="none" style={styles.sleeveEdge} />
        </Animated.View>

        {/* Minimal brushed-metal tonearm pivoting onto grooves while playing */}
        <View
          key="vinyl-tonearm"
          pointerEvents="none"
          style={[styles.tonearmMount, { top: Math.round(size * 0.08), right: -2, zIndex: 4, elevation: 20 }]}
        >
          <Animated.View
            style={[
              styles.tonearmPivot,
              { transform: [{ rotate: armRotate }] },
            ]}
          >
            <View style={styles.tonearmShaft} />
            <View style={[styles.tonearmHead, { borderBottomColor: accent }]} />
          </Animated.View>
          <View style={styles.gimbalBase}>
            <View style={styles.gimbalCap} />
          </View>
        </View>
      </View>
    );
  }

  if (styleMode === 'cassette') {
    const casW = size;
    const casH = Math.round(size * 0.65);
    const meta = formatBitrate(codec, bitrateKbps) || (isLiveRadio ? 'LIVE FM' : 'HI-FI');
    return (
      <View key="stage-cassette" style={[styles.wrap, { width: size, height: size }]}>
        <LinearGradient
          colors={['#25262C', '#141519', '#1D1E24']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.cassetteBody, { width: casW, height: casH }]}
        >
          {/* Corner screw rivets with dimensional slots */}
          <View style={[styles.screw, { top: 8, left: 8 }]}><View style={styles.screwSlot} /></View>
          <View style={[styles.screw, { top: 8, right: 8 }]}><View style={[styles.screwSlot, { transform: [{ rotate: '35deg' }] }]} /></View>
          <View style={[styles.screw, { bottom: 8, left: 8 }]}><View style={[styles.screwSlot, { transform: [{ rotate: '-25deg' }] }]} /></View>
          <View style={[styles.screw, { bottom: 8, right: 8 }]}><View style={[styles.screwSlot, { transform: [{ rotate: '70deg' }] }]} /></View>

          {/* Label strip */}
          <View style={[styles.cassetteLabel, { borderTopColor: accent }]}>
            <View style={styles.cassetteHeaderRow}>
              <Text style={[styles.cassetteSide, { color: accent }]}>
                {isLiveRadio ? 'SIDE A · LIVE' : 'SIDE A · HI-FI'}
              </Text>
              <Text style={styles.cassetteMeta}>{meta}</Text>
            </View>
            <Text numberOfLines={1} style={styles.cassetteTitle}>
              {title}
            </Text>
            <Text numberOfLines={1} style={styles.cassetteSub}>
              {subtitle}
            </Text>
          </View>

          {/* Dual spinning tape reels window with machined guide pins & acrylic sheen */}
          <View style={styles.reelWindow}>
            <View pointerEvents="none" style={styles.windowSheen} />
            <View style={styles.guidePin} />
            <Animated.View style={[styles.reel, { transform: [{ rotate }] }]}>
              <View style={styles.reelSpoke} />
              <View style={[styles.reelSpoke, { transform: [{ rotate: '60deg' }] }]} />
              <View style={[styles.reelSpoke, { transform: [{ rotate: '120deg' }] }]} />
              <View style={styles.reelHub} />
            </Animated.View>
            <View style={styles.tapeRibbon} />
            <Animated.View style={[styles.reel, { transform: [{ rotate }] }]}>
              <View style={styles.reelSpoke} />
              <View style={[styles.reelSpoke, { transform: [{ rotate: '60deg' }] }]} />
              <View style={[styles.reelSpoke, { transform: [{ rotate: '120deg' }] }]} />
              <View style={styles.reelHub} />
            </Animated.View>
            <View style={styles.guidePin} />
          </View>

          {/* Bottom trapezoid notch */}
          <View style={styles.cassetteNotch} />
        </LinearGradient>
      </View>
    );
  }

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.0] });

  return (
    <View key="stage-cover" style={[styles.wrap, { width: size, height: size }]}>
      {isLiveRadio && isPlaying ? (
        <Animated.View
          key="cover-live-halo"
          pointerEvents="none"
          style={[
            styles.liveHalo,
            {
              width: size,
              height: size,
              borderRadius: 20,
              borderColor: accent,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      ) : null}
      <StationArtwork
        uri={uri}
        seed={seed}
        title={title}
        isLiveRadio={isLiveRadio}
        size={size}
        borderRadius={18}
        shadow
        cropBorder
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveHalo: {
    position: 'absolute',
    borderWidth: 2,
  },
  vinylSleeve: {
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#19191E',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  sleeveEdge: {
    position: 'absolute',
    top: 6,
    bottom: 6,
    right: 0,
    width: 3,
    backgroundColor: 'rgba(0,0,0,0.42)',
  },
  vinylDisc: {
    backgroundColor: '#111114',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#2B2B33',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.65,
    shadowRadius: 30,
  },
  platterRim: {
    position: 'absolute',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  groove: {
    position: 'absolute',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  vinylLabel: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    overflow: 'hidden',
  },
  spindle: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#0B0B0D',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  tonearmMount: {
    position: 'absolute',
    top: 4,
    right: 6,
    width: 44,
    height: 120,
    alignItems: 'center',
  },
  gimbalBase: {
    position: 'absolute',
    top: 0,
    right: 2,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2A2B33',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 22,
  },
  gimbalCap: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#B8BAC4',
  },
  tonearmPivot: {
    position: 'absolute',
    top: 16,
    right: 17,
    width: 5,
    height: 112,
    transformOrigin: 'top',
    alignItems: 'center',
    elevation: 21,
  },
  tonearmShaft: {
    width: 4,
    height: 98,
    borderRadius: 3,
    backgroundColor: '#D4D6DF',
  },
  tonearmHead: {
    width: 14,
    height: 16,
    borderRadius: 3,
    backgroundColor: '#1E1F26',
    borderBottomWidth: 3,
    marginTop: -2,
  },
  cassetteBody: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 24,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.6,
    shadowRadius: 28,
    elevation: 18,
  },
  screw: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#363742',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  screwSlot: {
    width: 6,
    height: 1.2,
    backgroundColor: '#121318',
    borderRadius: 1,
  },
  cassetteLabel: {
    backgroundColor: '#ECE9E0',
    borderRadius: 8,
    borderTopWidth: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  cassetteHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  cassetteSide: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  cassetteMeta: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: '#555562',
    fontVariant: ['tabular-nums'],
  },
  cassetteTitle: {
    fontFamily: FONTS.heading,
    fontSize: 15,
    color: '#18181D',
  },
  cassetteSub: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: '#575765',
  },
  reelWindow: {
    height: 56,
    borderRadius: 10,
    backgroundColor: '#0E0F12',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    paddingHorizontal: 10,
    overflow: 'hidden',
  },
  windowSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  guidePin: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#8B8F9E',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#FFFFFF',
  },
  reel: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#C9CBD6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reelSpoke: {
    position: 'absolute',
    width: 28,
    height: 3,
    backgroundColor: '#8B8E9C',
    borderRadius: 2,
  },
  reelHub: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#15161B',
    borderWidth: 2,
    borderColor: '#E5E7EE',
  },
  tapeRibbon: {
    flex: 1,
    height: 8,
    marginHorizontal: 10,
    backgroundColor: '#2A1F1C',
    borderRadius: 2,
  },
  cassetteNotch: {
    position: 'absolute',
    bottom: 0,
    alignSelf: 'center',
    width: '52%',
    height: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
});
