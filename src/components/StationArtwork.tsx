import React, { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { FONTS, paletteForSeed } from '../theme/tokens';
import { isSafeArtworkUrl } from '../services/security';
import { getMonogram } from '../utils/format';

interface StationArtworkProps {
  uri?: string;
  seed?: string;
  title?: string;
  isLiveRadio: boolean;
  size: number;
  borderRadius?: number;
  shadow?: boolean;
  cropBorder?: boolean;
}

/**
 * Clean full-bleed cover artwork with zero wrapper border.
 * Always renders the editorial monogram vinyl tile underneath so loading,
 * failed, transparent, or tiny spacer favicons never leave a blank dark box.
 */
export const StationArtwork = React.memo(function StationArtwork({
  uri,
  seed,
  title = '',
  isLiveRadio,
  size,
  borderRadius = 10,
  shadow = false,
  cropBorder = false,
}: StationArtworkProps) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [uri]);

  const safeRemote = uri && isSafeArtworkUrl(uri) && !failed ? uri : null;
  const [c1, c2] = paletteForSeed(seed || title || (isLiveRadio ? 'Radio' : 'Music'));
  const monogram = getMonogram(title || (isLiveRadio ? 'Radio' : 'Music'));
  const fontSize = Math.round(size * 0.34);

  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius,
        },
        shadow ? styles.shadow : null,
      ]}
    >
      {/* Always render monogram tile underneath so slow/transparent/blank logos degrade cleanly */}
      <LinearGradient
        colors={[c1, c2]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={[
          styles.monogramWrap,
          {
            width: size,
            height: size,
            borderRadius,
          },
        ]}
      >
        <View style={styles.sheen} />
        {isLiveRadio || title ? (
          <Text
            numberOfLines={1}
            style={[
              styles.monogramText,
              { fontSize, letterSpacing: size >= 120 ? -1 : -0.4 },
            ]}
          >
            {monogram}
          </Text>
        ) : (
          <Ionicons
            name="musical-notes"
            size={Math.round(size * 0.4)}
            color="rgba(245, 245, 247, 0.72)"
          />
        )}
      </LinearGradient>

      {safeRemote ? (
        <Image
          source={{ uri: safeRemote }}
          style={[
            styles.remoteImg,
            {
              width: size,
              height: size,
              borderRadius,
              opacity: loaded ? 1 : 0,
              transform: cropBorder ? [{ scale: 1.09 }] : undefined,
            },
          ]}
          resizeMode="cover"
          onLoad={(e) => {
            const src = e.nativeEvent?.source;
            if (src && (src.width <= 16 || src.height <= 16)) {
              setFailed(true);
              return;
            }
            setLoaded(true);
          }}
          onError={() => setFailed(true)}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  outer: {
    overflow: 'hidden',
    backgroundColor: '#19191E',
    flexShrink: 0,
    position: 'relative',
  },
  shadow: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.55,
    shadowRadius: 32,
    elevation: 20,
  },
  monogramWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  remoteImg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '45%',
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
  },
  monogramText: {
    fontFamily: FONTS.heading,
    color: 'rgba(245, 245, 247, 0.80)',
  },
});
